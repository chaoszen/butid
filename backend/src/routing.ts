// Lower numeric priority wins. No cross-group fallback.
export async function eligibleRoutes(db:D1Database,groupId:string,modelId:string,at=Date.now()) {
  if(!Number.isSafeInteger(at)||at<0) throw new Error("invalid timestamp");
  return (await db.prepare(`
SELECT r.id AS route_id,r.upstream_model,r.priority,c.id AS channel_id,c.base_url,c.credential_ref,
 rp.id AS retail_price_id,rp.input_micro AS retail_input,rp.output_micro AS retail_output,rp.cache_read_micro AS retail_cache_read,rp.cache_write_micro AS retail_cache_write,
 pp.id AS procurement_price_id,pp.input_micro AS cost_input,pp.output_micro AS cost_output,pp.cache_read_micro AS cost_cache_read,pp.cache_write_micro AS cost_cache_write
FROM routes r JOIN group_models gm ON gm.group_id=r.group_id AND gm.model_id=r.model_id
JOIN groups g ON g.id=r.group_id JOIN models m ON m.id=r.model_id
JOIN channels c ON c.id=r.channel_id JOIN providers p ON p.id=c.provider_id
JOIN retail_prices rp ON rp.id=(SELECT id FROM retail_prices WHERE group_id=r.group_id AND model_id=r.model_id AND effective_at<=? ORDER BY effective_at DESC LIMIT 1)
JOIN procurement_prices pp ON pp.id=(SELECT id FROM procurement_prices WHERE route_id=r.id AND effective_at<=? ORDER BY effective_at DESC LIMIT 1)
WHERE r.group_id=? AND r.model_id=? AND r.enabled=1 AND gm.enabled=1 AND g.enabled=1 AND m.enabled=1 AND c.enabled=1 AND p.enabled=1
ORDER BY r.priority ASC,r.id ASC LIMIT 100
`).bind(at,at,groupId,modelId).all()).results;
}
// Public projection deliberately excludes credentials, procurement prices and upstream URLs.
export async function listGroupModels(db:D1Database,groupId:string,at=Date.now()) {
  return (await db.prepare(`
SELECT m.id,m.name,rp.input_micro,rp.output_micro,rp.cache_read_micro,rp.cache_write_micro
FROM group_models gm JOIN groups g ON g.id=gm.group_id JOIN models m ON m.id=gm.model_id
JOIN retail_prices rp ON rp.id=(SELECT id FROM retail_prices WHERE group_id=gm.group_id AND model_id=gm.model_id AND effective_at<=? ORDER BY effective_at DESC LIMIT 1)
WHERE gm.group_id=? AND gm.enabled=1 AND g.enabled=1 AND m.enabled=1
AND EXISTS(SELECT 1 FROM routes r JOIN channels c ON c.id=r.channel_id JOIN providers p ON p.id=c.provider_id WHERE r.group_id=gm.group_id AND r.model_id=m.id AND r.enabled=1 AND c.enabled=1 AND p.enabled=1 AND EXISTS(SELECT 1 FROM procurement_prices pp WHERE pp.route_id=r.id AND pp.effective_at<=?))
ORDER BY m.id LIMIT 100
`).bind(at,groupId,at).all()).results;
}
