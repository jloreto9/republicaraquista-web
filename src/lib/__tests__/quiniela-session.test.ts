import assert from "node:assert/strict";
import {
  QUINIELA_COOKIE_MAX_AGE_SECONDS,
  QUINIELA_COOKIE_NAME,
  buildSessionCookieOptions,
  checkRateLimit,
  generateDeviceToken,
  hashDeviceToken,
} from "../quiniela-session";

// 1. Device token & SHA-256 hash
const t1 = generateDeviceToken();
const t2 = generateDeviceToken();
assert.notEqual(t1, t2);
assert.ok(t1.length >= 32);

const h1 = hashDeviceToken(t1);
assert.equal(h1.length, 64);
assert.equal(h1, hashDeviceToken(t1));
assert.notEqual(h1, t1);
assert.notEqual(h1, hashDeviceToken(t2));

// 2. HttpOnly cookie options (180 days, no localStorage)
assert.equal(QUINIELA_COOKIE_NAME, "rc_quiniela_token");
assert.equal(QUINIELA_COOKIE_MAX_AGE_SECONDS, 180 * 24 * 60 * 60);

const prodCookie = buildSessionCookieOptions(t1, true);
assert.equal(prodCookie.name, "rc_quiniela_token");
assert.equal(prodCookie.value, t1);
assert.equal(prodCookie.httpOnly, true);
assert.equal(prodCookie.secure, true);
assert.equal(prodCookie.sameSite, "lax");
assert.equal(prodCookie.path, "/");
assert.equal(prodCookie.maxAge, 180 * 24 * 60 * 60);

const devCookie = buildSessionCookieOptions(t1, false);
assert.equal(devCookie.secure, false);

// 3. In-memory rate limiter
const key = `test-ip-${Date.now()}`;
assert.equal(checkRateLimit(key, 2, 60_000, 1000), true);
assert.equal(checkRateLimit(key, 2, 60_000, 2000), true);
assert.equal(checkRateLimit(key, 2, 60_000, 3000), false);
// Window resets after expiry
assert.equal(checkRateLimit(key, 2, 60_000, 62_000), true);

console.log("PASS: quiniela-session.test.ts");
