// Auth API — login / signup / session restore. The access token lives in
// MEMORY only (lib/api.ts); this module never stores it anywhere else.
// No password anywhere: the backend does not check one yet (Auth slice
// adds Argon2id); login today is email + clinic, for provisioned users.
import { api, apiRequest, getAccessToken, setAccessToken } from '@/lib/api';

// Resolve the clinic slug to a tenant id, then log in. Throws an Error
// with a stable message the login page maps to an Arabic field error.
export async function loginWithSlug(slug: string, email: string): Promise<void> {
  let tenant: { id: string };
  try {
    tenant = await api.tenantBySlug(slug.trim());
  } catch {
    throw new Error('unknown_clinic');
  }
  try {
    const { accessToken } = await api.login(tenant.id, email.trim());
    setAccessToken(accessToken);
  } catch {
    throw new Error('user_not_found');
  }
}

export async function signupWithStep2(body: {
  email: string;
  fullName: string;
  phone: string;
  clinicName: string;
  specialty?: string;
  city: string;
}): Promise<{ slug: string; name: string }> {
  const { accessToken, tenant } = await api.signupStep2(body);
  setAccessToken(accessToken);
  return tenant;
}

// Restore a session after a page reload: the in-memory token is gone, but
// the HTTP-only refresh cookie survives — one refresh call restores it.
export async function ensureSession(): Promise<boolean> {
  if (getAccessToken()) return true;
  try {
    const data = await apiRequest<{ accessToken: string }>('/auth/refresh', { method: 'POST' });
    if (!data.accessToken) return false;
    setAccessToken(data.accessToken);
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  try {
    await api.logout();
  } catch {
    // Best-effort: the local token is cleared either way.
  }
  setAccessToken(null);
}
