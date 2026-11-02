import { beforeEach, describe, expect, it } from "vitest";
import { getCachedUser, getToken, removeToken, setCachedUser, setToken } from "./api";

const store: Record<string, string> = {};

beforeEach(() => {
  for (const key of Object.keys(store)) delete store[key];
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    },
  });
});

describe("TC-SESSION: stay signed in after refresh", () => {
  it("stores and restores the JWT plus cached user", () => {
    setToken("jwt-token");
    setCachedUser({
      id: "1",
      email: "admin@proctorai.com",
      name: "Super Admin",
      role: "admin",
    });

    expect(getToken()).toBe("jwt-token");
    expect(getCachedUser()?.role).toBe("admin");
    expect(getCachedUser()?.email).toBe("admin@proctorai.com");
  });

  it("clears both token and cached user on logout", () => {
    setToken("jwt-token");
    setCachedUser({ id: "1", email: "a@b.com", name: "A", role: "student" });
    removeToken();
    expect(getToken()).toBeNull();
    expect(getCachedUser()).toBeNull();
  });
});
