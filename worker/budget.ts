// Optional SQLite Durable Object. All locations share *one* named object.
// Storage contains only UTC bucket names and counts, never prompts, IPs or secrets.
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
    if (!reserve && request.method !== "GET") return new Response(null, { status: 405 });
    const date = new Date().toISOString();
    const buckets = [[date.slice(0, 10), 25], [date.slice(0, 7), 250]] as const;
    const ok = this.store.transactionSync(() => {
      for (const [name, limit] of buckets) {
        const [row] = this.store.sql.exec("SELECT count FROM quota WHERE bucket = ?", name);
        if (row && row.count >= limit) return false;
      }
      if (reserve) {
        for (const [name] of buckets) {
          this.store.sql.exec("INSERT INTO quota VALUES (?, 1) ON CONFLICT(bucket) DO UPDATE SET count = count + 1",name);
        }
        this.store.sql.exec("DELETE FROM quota WHERE bucket < ?", date.slice(0, 7));
      }
      return true;
    });
    return new Response(null, { status: ok ? 204 : 429 });
  }
}
