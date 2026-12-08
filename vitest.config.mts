import { defineConfig } from 'vitest/config';

// Unit test settings. Next.js builds the app itself, so this is the only Vite
// config in the repo and is used only by Vitest. See "Writing unit tests" in
// README.md.
export default defineConfig({
  // `@/` imports resolve from the repo root, as in tsconfig.json's `paths`.
  resolve: { tsconfigPaths: true },
  test: {
    // Set for novices over speed: every test file imports what it uses
    // (`import { describe, it, expect, vi } from 'vitest'`) rather than relying
    // on magic globals, and every test starts from clean mocks, so a
    // `mockReturnValue` in one test can never leak into the next.
    globals: false,
    mockReset: true, // vi.fn(impl) goes back to impl; vi.fn() returns undefined
    restoreMocks: true, // vi.spyOn(obj, 'method') goes back to the real method
    unstubGlobals: true, // undoes vi.stubGlobal
    unstubEnvs: true, // undoes vi.stubEnv
    // React components render into a simulated browser.
    environment: 'jsdom',
    include: ['__tests__/**/*.test.{ts,tsx}'],
    setupFiles: ['__tests__/setup.ts'],
  },
});
