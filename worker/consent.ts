const encoder = new TextEncoder();
const lifetime = 10 * 60_000;
type Scope = { model: string; policy: string; credential: string; signingKey: string; until: number };
const input = (scope:Scope, deadline:number) => encoder.encode(JSON.stringify(["ask-chat-consent-v1",deadline,scope.policy,scope.until,scope.credential,scope.model]));
async function key(scope:Scope) {
  return crypto.subtle.importKey("raw", encoder.encode(scope.signingKey), {name:"HMAC",hash:"SHA-256"}, false, ["sign","verify"]);
}
export async function issueConsent(scope:Scope,now=Date.now()) {
  const deadline=Math.min(now+lifetime,scope.until);
  const mac=await crypto.subtle.sign("HMAC", await key(scope), input(scope,deadline));
  return deadline+"."+Array.from(new Uint8Array(mac),byte=>byte.toString(16).padStart(2,"0")).join("");
}
export async function verifyConsent(value:string,scope:Scope,now=Date.now()) {
  const hit=/^(\d{13})\.([a-f0-9]{64})$/.exec(value);
  if (!hit) return false;
  const deadline=Number(hit[1]);
  return deadline>now && deadline<=now+lifetime && deadline<=scope.until &&
    await crypto.subtle.verify("HMAC",await key(scope),Uint8Array.from(hit[2].match(/../g)!,s=>parseInt(s,16)),input(scope,deadline));
}
