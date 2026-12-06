import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthorAuthStore } from './authStore';

test('first-run setup flow hashes password, locks setup, and verifies Bearer sessions', () => {
  const store = new AuthorAuthStore({});
  assert.equal(store.isEnvConfigured(), false);
  assert.equal(store.isSetupRequired(), true);

  // Rejects short password
  const shortRes = store.claimInitialCredentials('emoncada', '12345');
  assert.equal(shortRes.ok, false);
  assert.equal(shortRes.status, 400);

  // Accepts valid first-run claim
  const claimRes = store.claimInitialCredentials('emoncada', 'Levitador2026!');
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.status, 201);
  assert.ok(claimRes.token);
  assert.equal(store.isSetupRequired(), false);

  // Second setup attempt is locked (409)
  const secondClaim = store.claimInitialCredentials('otro', 'OtraClave2026!');
  assert.equal(secondClaim.ok, false);
  assert.equal(secondClaim.status, 409);

  // Bearer token verifies and revokes properly
  const session = store.verifyBearerHeader(`Bearer ${claimRes.token}`);
  assert.ok(session);
  assert.equal(session.username, 'emoncada');

  assert.equal(store.revokeBearerHeader(`Bearer ${claimRes.token}`), true);
  assert.equal(store.verifyBearerHeader(`Bearer ${claimRes.token}`), null);

  // Subsequent login succeeds with right password and rejects wrong password
  const badLogin = store.login('emoncada', 'WrongPass123', '10.0.0.1');
  assert.equal(badLogin.ok, false);
  assert.equal(badLogin.status, 401);

  const okLogin = store.login('emoncada', 'Levitador2026!', '10.0.0.1');
  assert.equal(okLogin.ok, true);
  assert.equal(okLogin.status, 200);
  assert.ok(okLogin.token);
});

test('configured environment passcode overrides setup and enforces rate limiting', () => {
  const store = new AuthorAuthStore({
    username: 'moncada',
    passcode: 'SecretoUCV2026!',
  });

  assert.equal(store.isEnvConfigured(), true);
  assert.equal(store.isSetupRequired(), false);

  // Setup must be rejected when env passcode is configured
  const claimRes = store.claimInitialCredentials('otro', 'OtraClave2026!');
  assert.equal(claimRes.ok, false);
  assert.equal(claimRes.status, 409);

  // Valid env login works (username case-insensitive)
  const okLogin = store.login('Moncada', 'SecretoUCV2026!', '192.168.1.10');
  assert.equal(okLogin.ok, true);
  assert.ok(okLogin.token);

  // Tampered token fails verification
  assert.equal(store.verifyBearerHeader(`Bearer ${okLogin.token}tamper`), null);

  // Rate limit triggers after 10 failed attempts from same IP
  for (let i = 0; i < 10; i++) {
    const res = store.login('moncada', 'wrong-pass', '192.168.1.99');
    assert.equal(res.status, 401);
  }
  const blocked = store.login('moncada', 'SecretoUCV2026!', '192.168.1.99');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 429);
});
