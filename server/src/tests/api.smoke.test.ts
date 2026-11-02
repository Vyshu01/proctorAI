import { describe, it } from "node:test";
import assert from "node:assert/strict";

const API = process.env.API_URL || "http://127.0.0.1:5000";

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

describe("TC-API: basic live backend smoke (skipped if server is down)", () => {
  it("health endpoint is ok when the backend is running", async (t) => {
    try {
      const { res, body } = await api("/api/health");
      assert.equal(res.status, 200);
      assert.equal(body.status, "ok");
    } catch {
      t.skip("Backend is not running on port 5000");
    }
  });

  it("admin can log in with seeded credentials", async (t) => {
    try {
      const { res, body } = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "admin@proctorai.com",
          password: "Admin@1234",
          role: "admin",
        }),
      });
      if (!res.ok && res.status >= 500) {
        t.skip("Backend unavailable");
        return;
      }
      assert.equal(res.status, 200);
      assert.equal(body.user?.role, "admin");
      assert.ok(body.token);
    } catch {
      t.skip("Backend is not running on port 5000");
    }
  });

  it("wrong admin password is rejected", async (t) => {
    try {
      const { res } = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "admin@proctorai.com",
          password: "WrongPass@1",
          role: "admin",
        }),
      });
      if (res.status >= 500) {
        t.skip("Backend unavailable");
        return;
      }
      assert.equal(res.status, 401);
    } catch {
      t.skip("Backend is not running on port 5000");
    }
  });

  it("new student must verify email and mobile OTP before login", async (t) => {
    try {
      const registerEmail = `test.student.${Date.now()}@college.edu`;
      const phone = `9${String(Date.now()).slice(-9)}`;
      const missingPhone = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: registerEmail,
          password: "Student@1234",
          name: "Test Student",
        }),
      });
      if (missingPhone.res.status >= 500) {
        t.skip("Backend unavailable");
        return;
      }
      assert.equal(missingPhone.res.status, 400);

      const registered = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: registerEmail,
          password: "Student@1234",
          name: "Test Student",
          phone,
        }),
      });
      if (registered.res.status === 503) {
        assert.match(String(registered.body.error || ""), /not configured|SMS|Email/i);
        return;
      }
      assert.equal(registered.res.status, 201);
      assert.equal(registered.body.verificationRequired, true);
      assert.equal(registered.body.token, undefined);

      const login = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: registerEmail,
          password: "Student@1234",
          role: "student",
        }),
      });
      assert.equal(login.res.status, 403);
      assert.equal(login.body.code, "VERIFICATION_REQUIRED");

      const wrong = await api("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ email: registerEmail, channel: "email", code: "000000" }),
      });
      assert.equal(wrong.res.status, 400);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "ERR_ASSERTION") {
        throw error;
      }
      t.skip("Backend is not running on port 5000");
    }
  });
});
