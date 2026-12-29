import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const auth = readFileSync(new URL('../src/services/supabase-auth.ts', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
test('NEXORA standalone auth uses the shared Supabase Auth project and persists refreshable sessions only for standalone mode', () => {
  assert.match(auth, /VITE_SUPABASE_URL/);
  assert.match(auth, /VITE_SUPABASE_PUBLISHABLE_KEY/);
  assert.match(auth, /grant_type=password/);
  assert.match(auth, /grant_type=refresh_token/);
  assert.match(auth, /nexora\.auth\.session\.v1/);
  assert.match(auth, /verifyTikoraBridgeSession/);
  assert.match(auth, /window\.setTimeout\(\(\) =>/);
  assert.match(auth, /nexora-auth-changed/);
  assert.match(auth, /writeStoredSession\(\{ \.\.\.session, user \}\)/);
});
test('embedded NEXORA validates the TIKORA access token against Supabase before accepting the profile id', () => {
  assert.match(auth, /authRequest<NexoraAuthUser>\('\/user', accessToken\)/);
  assert.match(auth, /user\.id !== expectedUserId/);
  assert.match(app, /verifyTikoraBridgeSession\(payload\.accessToken, payload\.userId\)/);
  assert.match(app, /NEXORA_SESSION_VERIFIED/);
  assert.match(app, /NEXORA_SESSION_REJECTED/);
  assert.match(app, /payload\.expiresAt <= Math\.floor\(Date\.now\(\) \/ 1000\)/);
  assert.match(app, /event\.origin !== tikoraOrigin \|\| event\.source !== window\.parent/);
});
test('cloud preferences are persisted through the owner-protected NEXORA settings table', () => {
  assert.match(auth, /nexora_user_settings/);
  assert.match(auth, /on_conflict: 'user_id'/);
  assert.match(app, /loadNexoraSettings\(activeUserId\)/);
  assert.match(app, /saveNexoraSettings\(activeUserId/);
  assert.doesNotMatch(app, /userId=\{bridgeSession\?\.userId\}/);
  assert.match(app, /userId=\{activeUserId \?\? undefined\}/);
});
