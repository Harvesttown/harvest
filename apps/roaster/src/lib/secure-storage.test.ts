import { createChunkedSecureStorage, type SecureStoreLike } from "./secure-storage";

function fakeStore() {
  const items = new Map<string, string>();
  const store: SecureStoreLike = {
    getItemAsync: async (key) => items.get(key) ?? null,
    setItemAsync: async (key, value) => void items.set(key, value),
    deleteItemAsync: async (key) => void items.delete(key),
  };
  return { items, store };
}

describe("chunked secure storage", () => {
  it("returns null for a key that was never saved", async () => {
    const storage = createChunkedSecureStorage(fakeStore().store);
    expect(await storage.getItem("session")).toBeNull();
  });

  it("splits a long value into pieces under the Keychain limit and joins them back", async () => {
    const { items, store } = fakeStore();
    const storage = createChunkedSecureStorage(store);
    const value = "x".repeat(4000) + "é".repeat(100);

    await storage.setItem("session", value);

    expect(items.get("session.count")).toBe("3");
    for (const [key, piece] of items) {
      if (key !== "session.count") expect(piece.length).toBeLessThanOrEqual(1800);
    }
    expect(await storage.getItem("session")).toBe(value);
  });

  it("leaves no old pieces behind when a shorter value replaces a longer one", async () => {
    const { items, store } = fakeStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem("session", "y".repeat(5000));
    await storage.setItem("session", "short");

    expect([...items.keys()].sort()).toEqual(["session.0", "session.count"]);
    expect(await storage.getItem("session")).toBe("short");
  });

  it("removes every piece", async () => {
    const { items, store } = fakeStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem("session", "z".repeat(3000));
    await storage.removeItem("session");

    expect(items.size).toBe(0);
    expect(await storage.getItem("session")).toBeNull();
  });

  it("treats a value with a missing piece as not saved", async () => {
    const { items, store } = fakeStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem("session", "z".repeat(3000));
    items.delete("session.1");

    expect(await storage.getItem("session")).toBeNull();
  });
});
