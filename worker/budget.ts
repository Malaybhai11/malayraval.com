// One SQLite singleton. Keep the same UTC buckets, old reservations and
// migration. A question now permits exactly one call; reserve both atomically.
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
    if (new URL(request.url).pathname !== "/" || (!reserve && request.method !== "GET")) {
      return new Response(null, {status:405});
    }
    const date = new Date().toISOString();
    const buckets = [[date.slice(0, 10),25],[date.slice(0,7),250]] as const;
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
