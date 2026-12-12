// One global SQLite object. UTC counters, a private digest of the encrypted
// vault and a monotonic rejected-prefix count only. No keys, prompts or IPs.
interface Counter {
  sql: { exec(statement: string, ...args: string[]): Iterable<{ count: number }> };
  transactionSync<T>(fn: () => T): T;
}
export class AskBudget {
  private readonly store: Counter;
  constructor(state: { storage: Counter }) {
    this.store = state.storage;
    this.store.sql.exec("CREATE TABLE IF NOT EXISTS quota (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL)");
  }
  async fetch(request: Request): Promise<Response> {
    const reserve = request.method === "POST";
    const route = new URL(request.url).pathname;
    const probe = route === "/probe";
    const attempt = route === "/attempt";
    const verify = route === "/verified";
    const close = route === "/closed";
    if (!["/","/probe","/attempt","/verified","/closed"].includes(route) ||
        (!reserve && (route!=="/" || request.method!=="GET"))) return new Response(null,{status:405});
    const pool=request.headers.get("x-pool") ?? "";
    const position=Number(request.headers.get("x-position"));
    if ((pool && !/^(?:v2:)?[a-f0-9]{64}$/.test(pool)) || !Number.isInteger(position) || position<0 || position>19 || ((verify || close) && !pool))
      return new Response(null,{status:400});
    const date = new Date().toISOString();
    const buckets = [[date.slice(0, 10),25],[date.slice(0,7),250]] as const;
    const sql=this.store.sql;
    const count=(key:string)=>[...sql.exec("SELECT count FROM quota WHERE bucket = ?",key)][0]?.count;
    const add=(key:string)=>sql.exec("INSERT INTO quota VALUES (?, 1) ON CONFLICT(bucket) DO UPDATE SET count = count + 1",key);
    const result=this.store.transactionSync(()=>{
      const remainder=pool.startsWith("v2:");
      const grant=remainder?"owner-independent-remainder-v2":pool?"owner-independent-pool-v1":"owner-probe-marshell-primary-v1";
      const binding="pool:"+pool;
      const skip=count(binding)??0;
      if (probe && count(grant)) return {status:429};
      if (probe && remainder) {
        // The new approval is for the SAME vault with no success and no advancement past the first
        // account. No re-binding, reset of a consumed grant or previous win.
        const original=pool.slice(3);
        if (!count("owner-independent-pool-v1") || count("pool:"+original)!==0 ||
          count("verified:"+original)) return {status:403};
      }
      if (pool && !probe && (count("closed:"+pool) || count(binding)===undefined || (!attempt && !verify && !close && !count("verified:"+pool)))) return {status:403};
      if (close) { add("closed:"+pool); return {status:204}; }
      if (verify) {
        if (position!==skip) return {status:409};
        add("verified:"+pool);
        return {status:204};
      }
      // Both budgets are independent. Charge every rejected attempt too.
      for (const [key,limit] of buckets) {
        if ((!attempt && (count(key)??0)>=limit) || (count(key+":calls")??0)>=2*limit) return {status:429};
      }
      if (attempt && pool) {
        // An unambiguous billing rejection is the only way the Inception
        // SDK route can reach the next index. Keep that prefix quarantined.
        if (position<skip || position>skip+1) return {status:409};
        if (position===skip+1) add(binding);
      }
      if (reserve) {
        if (probe) {
          add(grant);
          if(pool) sql.exec("INSERT INTO quota VALUES (?, 0)",binding);
        }
        for (const [key] of buckets) add(attempt?key+":calls":key);
        sql.exec("DELETE FROM quota WHERE bucket < ?", date.slice(0, 7));
      }
      return {status:204,skip};
    });
    return new Response(null,{status:result.status,headers:{"x-skip":String(result.skip??0)}});
  }
}
