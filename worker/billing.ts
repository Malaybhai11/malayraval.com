// https://docs.inceptionlabs.ai/resources/error-codes
// Only move off the affected account in a separately approved independent
// pool. Do not infer independent funding from the status or key count.
export function accountBillingOnly(body?:string) {
  if (!body || body.length>2048) return false;
  let item;
  try { item=JSON.parse(body); } catch { return false; }
  const object=(value:unknown) => value && typeof value==="object" && !Array.isArray(value);
  if (!object(item) || Object.keys(item).length!==1 || !object(item.error)) return false;
  const error=item.error;
  if (Object.keys(error).some(k=>!["message","type","code","scope","param"].includes(k)) || error.param!=null) return false;
  const match=(field:unknown,re:RegExp)=>field==null || (typeof field==="string" && re.test(field));
  return match(error.scope,/^(?:key|api_key|credential|account)$/i) &&
    match(error.code,/^(?:payment_required|inactive_account|account_inactive|billing_inactive)$/i) &&
    match(error.type,/^(?:payment_required|billing_error|invalid_request_error|account_inactive|inactive_account)$/i) &&
    typeof error.message==="string" &&
    /^(?:account is inactive|payment required|billing is inactive)\.?$/i.test(error.message.trim());
}
