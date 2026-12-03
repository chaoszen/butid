// All amounts are integer micro-USD. Token categories must be disjoint.
export type Rates = {input:number;output:number;cacheRead:number|null;cacheWrite:number|null};
export type Usage = {input:number;output:number;cacheRead:number;cacheWrite:number};
export function amount(n:number):number {
  if(!Number.isSafeInteger(n)||n<0) throw new Error("invalid amount");
  return n;
}
export function charge(r:Rates,u:Usage):number {
  let total=0n;
  for(const k of ["input","output","cacheRead","cacheWrite"] as const){
    const tokens=amount(u[k]), rate=r[k];
    if(rate===null){if(tokens) throw new Error("unpriced usage");continue;}
    total+=BigInt(amount(rate))*BigInt(tokens);
  }
  return amount(Number((total+999999n)/1000000n));
}
