/**
 * A pretend Supabase client for screen tests: in-memory tables, simple
 * filters, and the database functions the app calls. Use it with
 *
 *   jest.mock("@/lib/supabase", () => jest.requireActual("@/test/fake-supabase"));
 *
 * and set up `server` in beforeEach (call resetServer()).
 */

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { code?: string; message: string } | null };
type RpcHandler = (args: Record<string, unknown>) => Result;

export const ROASTER_ID = "20000000-0000-4000-8000-000000000001";

export const server = {
  /** The saved login, or null when signed out. */
  session: null as null | { user: { id: string; email: string } },
  /** Which business the login belongs to (current_roaster_id). */
  roasterId: null as string | null,
  /** Passwords that log in. */
  passwords: { "sam@littlegull.test": "password123" } as Record<string, string>,
  tables: {} as Record<string, Row[]>,
  /** Tables whose reads fail, to test error screens. */
  failing: new Set<string>(),
  rpc: {} as Record<string, RpcHandler>,
  calls: [] as { name: string; args: Record<string, unknown> }[],
  signOuts: 0,
};

export function resetServer() {
  server.session = null;
  server.roasterId = null;
  server.tables = {
    roasters: [{ id: ROASTER_ID, business_name: "Little Gull Roasters", hold_hours: null }],
    app_settings: [{ default_hold_hours: 48 }],
    lot_catalogue: [],
    reservations: [],
    sample_requests: [],
  };
  server.failing = new Set();
  server.rpc = {};
  server.calls = [];
  server.signOuts = 0;
}

/** Signed in as Sam at Little Gull. */
export function signInAsRoaster() {
  server.session = { user: { id: "sam", email: "sam@littlegull.test" } };
  server.roasterId = ROASTER_ID;
}

class Query implements PromiseLike<Result> {
  private filters: ((row: Row) => boolean)[] = [];
  private mode: "many" | "maybeSingle" | "single" = "many";

  constructor(private readonly run: () => Result) {}

  select() {
    return this;
  }
  order() {
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }
  gt(column: string, value: string) {
    this.filters.push((row) => String(row[column]) > value);
    return this;
  }
  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }

  private result(): Result {
    const { data, error } = this.run();
    if (error) return { data: null, error };
    if (!Array.isArray(data)) return { data, error: null };
    const rows = data.filter((row) => this.filters.every((keep) => keep(row)));
    if (this.mode === "many") return { data: rows, error: null };
    if (this.mode === "single" && rows.length !== 1) {
      return { data: null, error: { code: "PGRST116", message: "not one row" } };
    }
    return { data: rows[0] ?? null, error: null };
  }

  then<A = Result, B = never>(
    onFulfilled?: ((value: Result) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve()
      .then(() => this.result())
      .then(onFulfilled, onRejected);
  }
}

export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: server.session } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      if (server.passwords[email] !== password) {
        return { error: { code: "invalid_credentials", message: "Invalid login credentials" } };
      }
      server.session = { user: { id: email, email } };
      return { error: null };
    },
    signOut: async () => {
      server.signOuts += 1;
      server.session = null;
      return { error: null };
    },
  },

  from(table: string) {
    return new Query(() =>
      server.failing.has(table)
        ? { data: null, error: { message: "network down" } }
        : { data: server.session ? (server.tables[table] ?? []) : [], error: null },
    );
  },

  rpc(name: string, args: Record<string, unknown> = {}) {
    return new Query(() => {
      if (name === "current_roaster_id") {
        return { data: server.session ? server.roasterId : null, error: null };
      }
      server.calls.push({ name, args });
      const handler = server.rpc[name];
      if (!handler) return { data: null, error: { message: `no fake for ${name}` } };
      return handler(args);
    });
  },
};
