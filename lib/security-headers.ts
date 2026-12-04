/**
 * Security response headers. The Content-Security-Policy carries a per-request nonce, so proxy.ts
 * builds it on each request, and the root layout renders every page per request so Next.js can put
 * that nonce on its scripts. Next.js reads the nonce back from the request's
 * Content-Security-Policy header. The other headers never change, so next.config.ts sends them.
 */

/** 128 random bits, base64-encoded, fresh for every request. */
export function createNonce(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64');
}

/**
 * Scripts, fonts and API calls are all same-origin. The Google fonts are downloaded by next/font
 * at build time and served from /_next/static/media.
 * - default-src 'none' denies anything not listed below (frames, media, objects, workers…).
 * - Only nonced scripts run; 'strict-dynamic' lets them load Next's other chunks. An injected
 *   <script>, inline event handler or javascript: URL in a lesson has no nonce and is blocked.
 * - In development React needs 'unsafe-eval' (it rebuilds server error stacks with eval).
 * - style-src allows inline styles on purpose: Scratch blocks and the markdown editor depend on
 *   them, and locking them down would be hard for student maintainers to keep working.
 * - img-src allows any https: image on purpose, because editors paste image URLs into lessons.
 *   data: is for the dropdown arrow in globals.css.
 * - Adding a third-party script, font, frame or API means listing it here, or the browser
 *   blocks it and logs why in its console.
 */
export function contentSecurityPolicy(
  nonce: string,
  isDev = process.env.NODE_ENV === 'development'
): string {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * Browser features denied to the page and to any frame (`=()`). To use one, change it to
 * `=(self)`. The list is every feature Chrome 158 knows about
 * (document.featurePolicy.features()), leaving out client hints (ch-*), aria-notify and
 * focus-without-user-activation, which are harmless or help accessibility and autofocus.
 * Firefox and Safari ignore most of this header.
 */
export const PERMISSIONS_POLICY = [
  // Sensors, capture and location
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'display-capture=()',
  'captured-surface-control=()',
  'speaker-selection=()',
  'accelerometer=()',
  'gyroscope=()',
  'magnetometer=()',
  'compute-pressure=()',
  'idle-detection=()',
  // Local network probing (local-network-access is the name Chrome used before the split)
  'local-network=()',
  'loopback-network=()',
  'local-network-access=()',
  // Hardware
  'usb=()',
  'serial=()',
  'hid=()',
  'midi=()',
  'gamepad=()',
  'xr-spatial-tracking=()',
  'screen-wake-lock=()',
  'window-management=()',
  'local-fonts=()',
  'keyboard-map=()',
  // Credentials and payments
  'payment=()',
  'otp-credentials=()',
  'identity-credentials-get=()',
  'digital-credentials-get=()',
  'digital-credentials-create=()',
  'publickey-credentials-get=()',
  'publickey-credentials-create=()',
  'storage-access=()',
  // Media and playback
  'fullscreen=()',
  'autoplay=()',
  'picture-in-picture=()',
  'encrypted-media=()',
  'media-playback-while-not-visible=()',
  'on-device-speech-recognition=()',
  // Clipboard API (keyboard copy and paste still work)
  'clipboard-read=()',
  'clipboard-write=()',
  // Built-in AI
  'language-model=()',
  'language-detector=()',
  'summarizer=()',
  'translator=()',
  // Ads and tracking
  'browsing-topics=()',
  'interest-cohort=()',
  'private-state-token-issuance=()',
  'private-state-token-redemption=()',
  // Legacy or background behaviour nothing here relies on. Don't add unload=(): Cypress relies on
  // the unload event and hangs without it.
  'sync-xhr=()',
  'deferred-fetch=()',
  'deferred-fetch-minimal=()',
  'web-app-installation=()',
  'cross-origin-isolated=()',
].join(', ');

export const STATIC_SECURITY_HEADERS = [
  { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
];
