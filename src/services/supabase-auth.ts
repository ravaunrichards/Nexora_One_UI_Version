export type NexoraAuthUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};
export type NexoraAuthSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: NexoraAuthUser;
};
export type NexoraSettingsRecord = {
  edition: string;
  appearance: Record<string, unknown>;
};
const env = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env;
const supabaseUrl = (env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
export const supabaseConfigured = Boolean(supabaseUrl && publishableKey);
const SESSION_KEY = 'nexora.auth.session.v1';
let standaloneSession: NexoraAuthSession | null = null;
let refreshTimer: number | null = null;
let bridgeAccessToken: string | null = null;
let bridgeUserId: string | null = null;

function requireConfig() {
  if (!supabaseConfigured) throw new Error('NEXORA authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for this deployment.');
}
function readStoredSession(): NexoraAuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as NexoraAuthSession;
    return value && typeof value.access_token === 'string' && typeof value.refresh_token === 'string' && value.user?.id ? value : null;
  } catch { return null; }
}
function writeStoredSession(session: NexoraAuthSession | null) {
  standaloneSession = session;
  if (typeof window !== 'undefined') {
    if (refreshTimer !== null) window.clearTimeout(refreshTimer);
    refreshTimer = null;
    try {
      if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(SESSION_KEY);
    } catch { /* The current session remains usable in memory when browser storage is disabled. */ }
    if (session) {
      const refreshDelay = Math.max(1000, (session.expires_at - Math.floor(Date.now() / 1000) - 60) * 1000);
      refreshTimer = window.setTimeout(() => {
        void refreshStandaloneSession(session).catch(() => writeStoredSession(null));
      }, refreshDelay);
    }
    window.dispatchEvent(new CustomEvent('nexora-auth-changed', { detail: session?.user ?? null }));
  }
}
function normalizeSession(value: Record<string, unknown>): NexoraAuthSession | null {
  if (typeof value.access_token !== 'string' || typeof value.refresh_token !== 'string' || !value.user || typeof value.user !== 'object') return null;
  const user = value.user as NexoraAuthUser;
  if (typeof user.id !== 'string') return null;
  const expiresIn = typeof value.expires_in === 'number' ? value.expires_in : 3600;
  const expiresAt = typeof value.expires_at === 'number' ? value.expires_at : Math.floor(Date.now() / 1000) + expiresIn;
  return { access_token: value.access_token, refresh_token: value.refresh_token, expires_at: expiresAt, user };
}
async function authRequest<T>(path: string, token?: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  requireConfig();
  const headers: Record<string, string> = { apikey: publishableKey, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(supabaseUrl + '/auth/v1' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.msg || payload?.message || payload?.error_description || payload?.error || 'Supabase authentication request failed (' + response.status + ').';
    throw new Error(String(message));
  }
  return payload as T;
}
export async function signInWithPassword(email: string, password: string): Promise<NexoraAuthUser> {
  const value = await authRequest<Record<string, unknown>>('/token?grant_type=password', undefined, { email: email.trim(), password });
  const session = normalizeSession(value);
  if (!session) throw new Error('Supabase did not return an active session. Confirm your email if this account requires verification.');
  writeStoredSession(session);
  return session.user;
}
export async function signUpWithPassword(email: string, password: string): Promise<{ user: NexoraAuthUser | null; needsEmailConfirmation: boolean }> {
  const value = await authRequest<Record<string, unknown>>('/signup', undefined, { email: email.trim(), password });
  const session = normalizeSession(value);
  if (session) writeStoredSession(session);
  const user = session?.user ?? (value.user && typeof value.user === 'object' ? value.user as NexoraAuthUser : null);
  return { user, needsEmailConfirmation: !session };
}
async function refreshStandaloneSession(session: NexoraAuthSession): Promise<NexoraAuthSession> {
  const value = await authRequest<Record<string, unknown>>('/token?grant_type=refresh_token', undefined, { refresh_token: session.refresh_token });
  const next = normalizeSession(value);
  if (!next) throw new Error('Supabase could not refresh the NEXORA session. Sign in again.');
  writeStoredSession(next);
  return next;
}
export async function restoreStandaloneSession(): Promise<NexoraAuthUser | null> {
  requireConfig();
  let session = standaloneSession ?? readStoredSession();
  if (!session) return null;
  try {
    if (session.expires_at <= Math.floor(Date.now() / 1000) + 90) session = await refreshStandaloneSession(session);
    const user = await authRequest<NexoraAuthUser>('/user', session.access_token);
    if (!user?.id || user.id !== session.user.id) throw new Error('The stored NEXORA session could not be verified.');
    writeStoredSession({ ...session, user });
    return user;
  } catch {
    writeStoredSession(null);
    return null;
  }
}
export async function signOutStandalone(): Promise<void> {
  const session = standaloneSession ?? readStoredSession();
  try { if (session?.access_token && supabaseConfigured) await authRequest('/logout?scope=local', session.access_token, undefined, 'POST'); }
  finally { writeStoredSession(null); }
}
export async function verifyTikoraBridgeSession(accessToken: string, expectedUserId: string): Promise<NexoraAuthUser> {
  if (!accessToken || !expectedUserId) throw new Error('The TIKORA session payload is incomplete.');
  const user = await authRequest<NexoraAuthUser>('/user', accessToken);
  if (!user?.id || user.id !== expectedUserId) throw new Error('The TIKORA session token does not match the supplied profile.');
  bridgeAccessToken = accessToken;
  bridgeUserId = user.id;
  return user;
}
export function clearTikoraBridgeSession() { bridgeAccessToken = null; bridgeUserId = null; }
export function activeNexoraUserId(): string | null {
  if (typeof window !== 'undefined' && window.parent !== window) return bridgeUserId;
  return (standaloneSession ?? readStoredSession())?.user?.id ?? null;
}
function activeAccessToken(): string | null {
  if (typeof window !== 'undefined' && window.parent !== window) return bridgeAccessToken;
  return (standaloneSession ?? readStoredSession())?.access_token ?? null;
}
async function restRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  requireConfig();
  const token = activeAccessToken();
  if (!token) throw new Error('An authenticated NEXORA session is required.');
  const headers: Record<string, string> = { apikey: publishableKey, Authorization: 'Bearer ' + token, Accept: 'application/json' };
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; headers.Prefer = 'resolution=merge-duplicates,return=minimal'; }
  const response = await fetch(supabaseUrl + '/rest/v1/' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(String(payload?.message || payload?.details || 'NEXORA settings request failed (' + response.status + ').'));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export async function loadNexoraSettings(userId: string): Promise<NexoraSettingsRecord | null> {
  const query = new URLSearchParams({ select: 'edition,appearance', user_id: 'eq.' + userId, limit: '1' });
  const rows = await restRequest<NexoraSettingsRecord[]>('nexora_user_settings?' + query.toString());
  return rows[0] ?? null;
}
export async function saveNexoraSettings(userId: string, edition: string, appearance: Record<string, unknown>): Promise<void> {
  const query = new URLSearchParams({ on_conflict: 'user_id' });
  await restRequest<void>('nexora_user_settings?' + query.toString(), 'POST', { user_id: userId, edition, appearance, updated_at: new Date().toISOString() });
}
