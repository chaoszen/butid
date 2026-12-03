import {DurableObject} from "cloudflare:workers";
import {amount} from "./billing";
type Reservation={keyId:string;maximum:number;state:"pending"|"settled"|"released";actual?:number};
type Budget={limit:number|null;spent:number;held:number};
type State={balance:number;held:number;sequence:number};
type Event={id:string;sequence:number;kind:"credit"|"charge";delta:number;reference:string;createdAt:number};
export class AccountLedger extends DurableObject {
  private async state(tx:DurableObjectTransaction):Promise<State>{
    return await tx.get<State>("state")??{balance:0,held:0,sequence:0};
  }
  private async event(tx:DurableObjectTransaction,s:State,kind:Event["kind"],delta:number,reference:string){
    s.sequence=amount(s.sequence+1);
    const e:Event={id:crypto.randomUUID(),sequence:s.sequence,kind,delta,reference,createdAt:Date.now()};
    await tx.put("outbox:"+String(s.sequence).padStart(16,"0"),e);
  }
  async reservation(id:string){return await this.ctx.storage.get<Reservation>("reservation:"+id)??null;}
  async outbox(limit=100){if(!Number.isInteger(limit)||limit<1||limit>100)throw new Error("invalid limit");return Array.from((await this.ctx.storage.list<Event>({prefix:"outbox:",limit})).values());}
  async acknowledge(sequence:number,eventId:string){
    amount(sequence);const key="outbox:"+String(sequence).padStart(16,"0");
    await this.ctx.storage.transaction(async tx=>{const event=await tx.get<Event>(key);if(!event)return;if(event.id!==eventId)throw new Error("outbox conflict");await tx.delete(key);});
  }
  async balance(){const s=await this.ctx.storage.get<State>("state")??{balance:0,held:0,sequence:0};return {...s,available:s.balance-s.held};}
  // Trusted internal callers only; payment verification is outside this class.
  async credit(reference:string,value:number){
    amount(value);if(!reference||!value)throw new Error("invalid credit");
    return this.ctx.storage.transaction(async tx=>{
      const old=await tx.get<number>("credit:"+reference);
      if(old!==undefined){if(old!==value)throw new Error("idempotency conflict");return;}
      const s=await this.state(tx);s.balance=amount(s.balance+value);
      await this.event(tx,s,"credit",value,reference);
      await tx.put("state",s);await tx.put("credit:"+reference,value);
    });
  }
  async setBudget(keyId:string,limit:number|null){
    if(!keyId)throw new Error("invalid key");
    if(limit!==null)amount(limit);
    await this.ctx.storage.transaction(async tx=>{
      const b=await tx.get<Budget>("key:"+keyId)??{limit:null,spent:0,held:0};
      if(limit!==null&&limit<b.spent+b.held)throw new Error("budget below committed usage");
      await tx.put("key:"+keyId,{...b,limit});
    });
  }
  async reserve(id:string,keyId:string,maximum:number){
    amount(maximum);if(!id||!keyId||!maximum)throw new Error("invalid reservation");
    return this.ctx.storage.transaction(async tx=>{
      const old=await tx.get<Reservation>("reservation:"+id);
      if(old){if(old.keyId!==keyId||old.maximum!==maximum)throw new Error("idempotency conflict");return old;}
      const s=await this.state(tx), b=await tx.get<Budget>("key:"+keyId);
      if(!b)throw new Error("key budget not initialized");
      if(maximum>s.balance-s.held)throw new Error("insufficient balance");
      if(b.limit!==null&&maximum>b.limit-b.spent-b.held)throw new Error("key budget exceeded");
      s.held=amount(s.held+maximum);b.held=amount(b.held+maximum);
      const r:Reservation={keyId,maximum,state:"pending"};
      await tx.put("state",s);await tx.put("key:"+keyId,b);await tx.put("reservation:"+id,r);return r;
    });
  }
  async settle(id:string,actual:number){return this.finish(id,amount(actual),false);}
  // Release only after verified non-billable outcome, never on ambiguous timeout.
  async release(id:string){return this.finish(id,0,true);}
  private async finish(id:string,actual:number,release:boolean){
    return this.ctx.storage.transaction(async tx=>{
      const r=await tx.get<Reservation>("reservation:"+id);
      if(!r)throw new Error("unknown reservation");
      const target=release?"released":"settled";
      if(r.state!=="pending"){if(r.state!==target||r.actual!==actual)throw new Error("idempotency conflict");return r;}
      if(actual>r.maximum)throw new Error("reconciliation required");
      const s=await this.state(tx),b=await tx.get<Budget>("key:"+r.keyId);
      if(!b)throw new Error("missing budget");
      s.held=amount(s.held-r.maximum);s.balance=amount(s.balance-actual);
      b.held=amount(b.held-r.maximum);b.spent=amount(b.spent+actual);
      if(!release)await this.event(tx,s,"charge",-actual,id);
      const next:Reservation={...r,state:target,actual};
      await tx.put("state",s);await tx.put("key:"+r.keyId,b);await tx.put("reservation:"+id,next);return next;
    });
  }
}
