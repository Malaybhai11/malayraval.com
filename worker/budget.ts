// One SQLite singleton. Keep the same UTC buckets, old reservations and
// migration. A question now permits exactly one call; reserve both atomically.
interface Counter {
  sql: { exec(statement: string, ...args: string[]): Iterable<{ count: number }> };
  transactionSync<T>(fn: () => T): T;
}
export const expandedPilot = "mercury-direct-v1,100/day,250/month";

export class AskBudget {
  private readonly dailyLimit: number;
  private readonly store: Counter;
  constructor(state: { storage: Counter }, env: { ASK_LIMITED_PILOT?: string; ASK_ROUTE_POLICY?: string; ASK_PROVIDER_SPEND_CAP_CONFIRMED?: string }) {
    this.dailyLimit = env.ASK_ROUTE_POLICY === "mercury-direct-v1" &&
      env.ASK_PROVIDER_SPEND_CAP_CONFIRMED === "no" && env.ASK_LIMITED_PILOT === expandedPilot ? 100 : 25;
    this.store = state.storage;
    this.store.sql.exec("CREATE TABLE IF NOT EXISTS quota (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL)");
  }
  async fetch(request: Request): Promise<Response> {
    const reserve = request.method === "POST";
    if (new URL(request.url).pathname !== "/" || (!reserve && request.method !== "GET")) {
      return new Response(null, {status:405});
    }
    const date = new Date().toISOString();
    const buckets = [[date.slice(0, 10),this.dailyLimit],[date.slice(0,7),250]] as const;
    const sql = this.store.sql;
    const count = (key:string) => [...sql.exec("SELECT count FROM quota WHERE bucket = ?",key)][0]?.count ?? 0;
    const add = (key:string) => sql.exec("INSERT INTO quota VALUES (?, 1) ON CONFLICT(bucket) DO UPDATE SET count = count + 1",key);
    const status = this.store.transactionSync(() => {
      for (const [key,limit] of buckets) {
        if (count(key) >= limit || count(key + ":calls") >= 2 * limit) return 429;
      }
      if (reserve) {
        for (const [key] of buckets) { add(key); add(key + ":calls"); }
        sql.exec("DELETE FROM quota WHERE bucket < ?", date.slice(0, 7));
      }
      return 204;
    });
    return new Response(null,{status});
  }
}
