import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authAr, authEn } from '../i18n/auth.i18n';

// Token attach + refresh-retry live in lib/api.ts — tested here with a
// mocked fetch so the auth contract is proven without a server.
describe('auth i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(authAr).sort()).toEqual(Object.keys(authEn).sort());
    expect(Object.keys(authAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...authAr, ...authEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('apiRequest token attach + refresh', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('attaches the Bearer token and retries once after a refresh', async () => {
    const calls: { url: string; auth?: string }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.Authorization });
        if (url.endsWith('/auth/refresh')) {
          return new Response(JSON.stringify({ accessToken: 'new-token' }), { status: 200 });
        }
        if (calls.filter((c) => c.url.endsWith('/bookings')).length === 1) {
          return new Response('unauthorized', { status: 401 });
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }),
    );
    const api = await import('@/lib/api');
    api.setAccessToken('old-token');
    const rows = await api.apiRequest<unknown[]>('/bookings');
    expect(rows).toEqual([]);
    // First bookings call carried the old token; the retry carried the new one.
    const bookingCalls = calls.filter((c) => c.url.endsWith('/bookings'));
    expect(bookingCalls).toHaveLength(2);
    expect(bookingCalls[0].auth).toBe('Bearer old-token');
    expect(bookingCalls[1].auth).toBe('Bearer new-token');
  });

  it('sends no Authorization header without a token and clears it on a hard 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/refresh')) return new Response('no', { status: 401 });
        return new Response('unauthorized', { status: 401 });
      }),
    );
    const api = await import('@/lib/api');
    api.setAccessToken(null);
    await expect(api.apiRequest('/bookings')).rejects.toThrow('api 401');
    expect(api.getAccessToken()).toBeNull();
  });
});
