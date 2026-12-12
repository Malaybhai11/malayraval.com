// https://docs.inceptionlabs.ai/resources/error-codes
// Inception 402 is a billing/quota denial; never infer independent funding
// from it. Only an owner-confirmed independent pool can contain another key.
// A provider/shared policy indication, unknown scope, malformed or oversized
// structured error always stops. No message or billing metadata leaves here.
export function accountBillingOnly(body="") {
  if (body.length>2048) return false;
  let text=body.trim();
  if (text.startsWith("{") || text.startsWith("[") || text.startsWith('"')) {
    try {
      let unknown=false;
      const json=JSON.parse(text,(k,v)=>{
        if (/^(?:scope|limit_scope|billing_scope|applies_to)$/i.test(k) &&
            (typeof v!=="string" || !/^(?:api_key|key|credential|account)$/i.test(v))) unknown=true;
        return v;
      });
      if (unknown || Array.isArray(json)) return false;
      text=JSON.stringify(json);
    } catch { return false; }
  }
  // Match both human-readable messages and machine enums. A blank / scalar
  // 402 still carries the provider-documented HTTP meaning. Never treat any
  // authorization, suspension, trial or rate-limiting response as billable.
  const normalized=text.toLowerCase().replaceAll("https://platform.inceptionlabs.ai/","").replace(/[^a-z0-9]+/g," ");
  if (/organi[sz]ation|(?:^| )org(?: |$)|provider|project|service|platform|workspace|team|tenant|policy|common|global|region|shared|across|system wide|all accounts|all keys|all users|abuse|fraud|suspension|suspend|block|ban(?:ned)?\b|disabled|forbidden|unauthori[sz]ed|invalid (?:api )?key|access denied|restricted|enforcement|trial|free tier|bonus|promo|rate limit|retry after|too many requests|spend(?:ing)? cap|hard limit|security|terms of use/.test(normalized)) return false;
  return !text || /payment|billing|inactive|balance|credit|quota|funds|402/.test(normalized);
}
