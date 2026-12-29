import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const auth = readFileSync(new URL('../src/services/supabase-auth.ts', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const tikora = readFileSync(new URL('../../Tikora/src/NexoraFeature.tsx', import.meta.url), 'utf8');
test('NEXORA standalone auth uses the shared Supabase Auth project and persists refreshable sessions only for standalone mode', () => {
  assert.match(auth, /VITE_SUPABASE_URL/);
  assert.match(auth, /VITE_SUPABASE_PUBLISHABLE_KEY/);
  assert.match(auth, /grant_type=password/);
  assert.match(auth, /grant_type=refresh_token/);
  assert.match(auth, /nexora\.auth\.session\.v1/);
  assert.match(auth, /verifyTikoraBridgeSession/);
});
test('embedded NEXORA validates the TIKORA access token against Supabase before accepting the profile id', () => {
  assert.match(auth, /authRequest<NexoraAuthUser>\('\/user', accessToken\)/);
  assert.match(auth, /user\.id !== expectedUserId/);
  assert.match(app, /verifyTikoraBridgeSession\(payload\.accessToken, payload\.userId\)/);
  assert.match(app, /event\.origin !== tikoraOrigin \|\| event\.source !== window\.parent/);
});
test('TIKORA passes an access token but never shares the refresh token with the iframe', () => {
  assert.match(tikora, /accessToken: session\.access_token/);
  assert.match(tikora, /expiresAt: session\.expires_at/);
  assert.doesNotMatch(tikora, /refreshToken: session\.refresh_token/);
});
test('cloud preferences are persisted through the owner-protected NEXORA settings table', () => {
  assert.match(auth, /nexora_user_settings/);
  assert.match(auth, /on_conflict: 'user_id'/);
  assert.match(app, /loadNexoraSettings\(activeUserId\)/);
  assert.match(app, /saveNexoraSettings\(activeUserId/);
});
