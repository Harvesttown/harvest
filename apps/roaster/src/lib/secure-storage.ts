import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** The storage shape Supabase expects for keeping the login session. */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** The parts of expo-secure-store we use (swappable in tests). */
export interface SecureStoreLike {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

// Some iOS versions reject Keychain values over about 2 KB, and a Supabase
// session is often bigger. So values are split into chunks, each stored as
// its own Keychain/Keystore entry, with a count entry saying how many.
const CHUNK_SIZE = 1800;

export function createChunkedSecureStorage(store: SecureStoreLike): KeyValueStorage {
  const countKey = (key: string) => `${key}.count`;
  const chunkKey = (key: string, index: number) => `${key}.${index}`;

  async function removeItem(key: string) {
    const count = Number((await store.getItemAsync(countKey(key))) ?? 0);
    await store.deleteItemAsync(countKey(key));
    await Promise.all(
      Array.from({ length: count }, (_, i) => store.deleteItemAsync(chunkKey(key, i))),
    );
  }

  return {
    async getItem(key) {
      const count = Number((await store.getItemAsync(countKey(key))) ?? 0);
      if (!count) return null;
      const chunks = await Promise.all(
        Array.from({ length: count }, (_, i) => store.getItemAsync(chunkKey(key, i))),
      );
      // A missing piece means the value is damaged: treat it as not there.
      if (chunks.some((chunk) => chunk === null)) return null;
      return chunks.join("");
    },

    async setItem(key, value) {
      await removeItem(key);
      const chunks = value.match(new RegExp(`[\\s\\S]{1,${CHUNK_SIZE}}`, "g")) ?? [""];
      await Promise.all(chunks.map((chunk, i) => store.setItemAsync(chunkKey(key, i), chunk)));
      // Written last, so a half-written value is never read back.
      await store.setItemAsync(countKey(key), String(chunks.length));
    },

    removeItem,
  };
}

/** Browser storage for the web version (the Keychain doesn't exist there). */
function createWebStorage(): KeyValueStorage {
  const local = typeof window === "undefined" ? undefined : window.localStorage;
  return {
    getItem: async (key) => local?.getItem(key) ?? null,
    setItem: async (key, value) => local?.setItem(key, value),
    removeItem: async (key) => local?.removeItem(key),
  };
}

/** Keychain (iOS) / Keystore (Android) on phones, browser storage on the web. */
export const secureStorage: KeyValueStorage =
  Platform.OS === "web" ? createWebStorage() : createChunkedSecureStorage(SecureStore);
