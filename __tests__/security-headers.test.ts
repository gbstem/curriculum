/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  contentSecurityPolicy,
  createNonce,
  PERMISSIONS_POLICY,
  STATIC_SECURITY_HEADERS,
} from '../lib/security-headers';

const directives = (policy: string) =>
  new Map(
    policy.split('; ').map((d) => {
      const [name, ...values] = d.split(' ');
      return [name, values.join(' ')];
    })
  );

describe('createNonce', () => {
  it('is 128 bits of base64, fresh on every call', () => {
    const a = createNonce();
    expect(Buffer.from(a, 'base64')).toHaveLength(16);
    expect(createNonce()).not.toBe(a);
  });
});

describe('contentSecurityPolicy', () => {
  const prod = directives(contentSecurityPolicy('abc123', false));

  it('denies everything not listed', () => {
    expect(prod.get('default-src')).toBe("'none'");
    expect(prod.get('base-uri')).toBe("'none'");
    expect(prod.get('form-action')).toBe("'none'");
    expect(prod.get('frame-ancestors')).toBe("'none'");
  });

  it('runs only nonced scripts, with no inline or eval escape hatch', () => {
    expect(prod.get('script-src')).toBe("'nonce-abc123' 'strict-dynamic'");
  });

  it('allows eval in development only', () => {
    const dev = directives(contentSecurityPolicy('abc123', true));
    expect(dev.get('script-src')).toBe("'nonce-abc123' 'strict-dynamic' 'unsafe-eval'");
  });

  it('keeps fonts and connections same-origin', () => {
    expect(prod.get('font-src')).toBe("'self'");
    expect(prod.get('connect-src')).toBe("'self'");
  });

  it('lets lessons use inline styles (Scratch blocks) and any https image', () => {
    expect(prod.get('style-src')).toBe("'self' 'unsafe-inline'");
    expect(prod.get('img-src')).toBe("'self' data: https:");
  });
});

describe('PERMISSIONS_POLICY', () => {
  const entries = PERMISSIONS_POLICY.split(', ');

  it('denies every listed feature to the page and its frames', () => {
    for (const entry of entries) expect(entry).toMatch(/^[a-z0-9-]+=\(\)$/);
  });

  it.each(['camera', 'microphone', 'geolocation', 'payment', 'fullscreen', 'usb'])(
    'denies %s',
    (feature) => {
      expect(entries).toContain(`${feature}=()`);
    }
  );
});

it('leaves unload alone, because Cypress hangs without it', () => {
  expect(PERMISSIONS_POLICY).not.toContain('unload=');
});

describe('STATIC_SECURITY_HEADERS', () => {
  it('sends the headers that are the same for every response', () => {
    expect(STATIC_SECURITY_HEADERS).toEqual([
      { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
    ]);
  });
});
