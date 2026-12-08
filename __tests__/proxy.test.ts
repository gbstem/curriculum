import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';

// Mock next/server to avoid importing real web spec extensions in Node environment.
// Plain functions, not vi.fn(...): beforeEach calls vi.resetAllMocks(), which
// would otherwise strip these implementations and make every call return undefined.
vi.mock('next/server', () => ({
  NextResponse: {
    next: (init?: { request: { headers: Headers } }) => ({
      type: 'next',
      requestHeaders: init?.request.headers,
      headers: new Headers(),
    }),
    redirect: (url: URL) => ({ type: 'redirect', url: url.toString(), headers: new Headers() }),
  },
}));

import { proxy } from '../proxy';
import { getIronSession } from 'iron-session';

vi.mock('iron-session', () => ({
  getIronSession: vi.fn(),
}));

function makeRequest(pathAndQuery: string, headers: Record<string, string> = {}) {
  const url = `http://localhost:3000${pathAndQuery}`;
  const { pathname, search, searchParams } = new URL(url);
  return {
    nextUrl: { pathname, search, searchParams },
    url,
    headers: new Headers(headers),
  } as unknown as import('next/server').NextRequest;
}

describe('proxy middleware', () => {
  let mockSession: { isLoggedIn: boolean; save: Mock };

  beforeEach(() => {
    mockSession = { isLoggedIn: false, save: vi.fn() };
    (getIronSession as Mock).mockResolvedValue(mockSession);
  });

  it('redirects to /login when not logged in and not already on /login', async () => {
    const result = await proxy(makeRequest('/cs'));
    expect(result).toMatchObject({
      type: 'redirect',
      url: 'http://localhost:3000/login?redirect=%2Fcs',
    });
  });

  it('preserves the deep-linked destination (including query string) in the redirect param', async () => {
    const result = await proxy(makeRequest('/cs/scratch1A?foo=bar'));
    expect(result).toMatchObject({
      type: 'redirect',
      url: 'http://localhost:3000/login?redirect=%2Fcs%2Fscratch1A%3Ffoo%3Dbar',
    });
  });

  it('does not add a redirect param when the destination is already home', async () => {
    const result = await proxy(makeRequest('/'));
    expect(result).toMatchObject({ type: 'redirect', url: 'http://localhost:3000/login' });
  });

  it('sends a logged-in user visiting /login back to their originally-requested destination', async () => {
    mockSession.isLoggedIn = true;
    const result = await proxy(makeRequest('/login?redirect=%2Fcs%2Fscratch1A'));
    expect(result).toMatchObject({
      type: 'redirect',
      url: 'http://localhost:3000/cs/scratch1A',
    });
    expect(mockSession.save).not.toHaveBeenCalled();
  });

  it('ignores a protocol-relative redirect param (open-redirect guard) and falls back home', async () => {
    mockSession.isLoggedIn = true;
    const result = await proxy(makeRequest('/login?redirect=%2F%2Fevil.example.com'));
    expect(result).toMatchObject({ type: 'redirect', url: 'http://localhost:3000/' });
  });

  it('does not redirect when not logged in and already on /login', async () => {
    const result = await proxy(makeRequest('/login'));
    expect(result).toMatchObject({ type: 'next' });
    expect(mockSession.save).not.toHaveBeenCalled();
  });

  it('redirects home when logged in and visiting /login', async () => {
    mockSession.isLoggedIn = true;
    const result = await proxy(makeRequest('/login'));
    expect(result).toMatchObject({ type: 'redirect', url: 'http://localhost:3000/' });
    expect(mockSession.save).not.toHaveBeenCalled();
  });

  it('skips entirely for API, _next, favicon, and images paths', async () => {
    for (const pathname of ['/api/auth', '/_next/static/x.js', '/favicon.ico', '/images/x.png']) {
      const result = await proxy(makeRequest(pathname));
      expect(result).toMatchObject({ type: 'next' });
    }
    expect(mockSession.save).not.toHaveBeenCalled();
  });

  it('extends (saves) the session on a real, logged-in navigation', async () => {
    mockSession.isLoggedIn = true;
    const result = await proxy(makeRequest('/cs'));
    expect(result).toMatchObject({ type: 'next' });
    expect(mockSession.save).toHaveBeenCalledTimes(1);
  });

  it('does not extend the session for a Next.js client-router RSC fetch (prefetch or in-app transition)', async () => {
    // Regression test: re-saving on one of these re-issues a freshly-extended
    // Set-Cookie for a session that may already be gone. If that response
    // lands after an in-flight logout's cookie-clearing response, it revives
    // the just-destroyed session and the user never actually gets logged out.
    // Confirmed empirically (temporary request logging against a live
    // server) that every such background request carries `next-url`, and no
    // genuine top-level page load or first-party API call ever does.
    mockSession.isLoggedIn = true;
    const result = await proxy(makeRequest('/cs', { 'next-url': '/' }));
    expect(result).toMatchObject({ type: 'next' });
    expect(mockSession.save).not.toHaveBeenCalled();
  });

  it('sends the same fresh nonce policy to Next.js (request) and the browser (response)', async () => {
    mockSession.isLoggedIn = true;
    const first = (await proxy(makeRequest('/cs'))) as any;
    const second = (await proxy(makeRequest('/cs'))) as any;
    const policy = first.headers.get('Content-Security-Policy');
    expect(policy).toMatch(/script-src 'nonce-[A-Za-z0-9+/]+=*' 'strict-dynamic'/);
    expect(first.requestHeaders.get('Content-Security-Policy')).toBe(policy);
    expect(second.headers.get('Content-Security-Policy')).not.toBe(policy);
  });

  it.each([
    ['a redirect to /login', '/cs'],
    ['the login page', '/login'],
    ['an API route', '/api/auth'],
  ])('sends the policy on %s', async (_name, path) => {
    const result = (await proxy(makeRequest(path))) as any;
    expect(result.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
  });
});
