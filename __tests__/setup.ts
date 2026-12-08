import '@testing-library/jest-dom/vitest';
// The lint rule assumes test globals are on, in which case Testing Library
// cleans up by itself. They're off here, so the afterEach below is needed.
// eslint-disable-next-line testing-library/no-manual-cleanup
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Unmount whatever a test rendered, so the next test starts with an empty
// page. (Testing Library only does this by itself when test globals are on.)
afterEach(() => {
  cleanup();
});

// lib/sessionOptions.ts now throws at import time if NEXT_CURRICULUM_SESSION_PASSWORD isn't
// set (see fix for hardcoded fallback secret). Tests never seal/unseal a real cookie,
// so provide a clearly-marked, test-only value here rather than requiring a real
// secret in the test environment.
if (!process.env.NEXT_CURRICULUM_SESSION_PASSWORD) {
  process.env.NEXT_CURRICULUM_SESSION_PASSWORD =
    'test_only_iron_session_password_not_for_production_use_x';
}

// Global mocks for the modular firebase-admin entry points
vi.mock('firebase-admin/app', () => ({
  initializeApp: vi.fn(),
  getApps: vi.fn(() => []),
  cert: vi.fn(),
}));

vi.mock('firebase-admin/auth', () => ({
  getAuth: vi.fn(() => ({})),
}));

vi.mock('firebase-admin/firestore', () => ({
  getFirestore: vi.fn(() => ({ collection: vi.fn() })),
  FieldValue: {
    serverTimestamp: vi.fn(() => 'mock-server-timestamp'),
  },
}));

// Global mock for firebase/app
vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(),
  getApps: vi.fn(() => []),
  getApp: vi.fn(),
}));

// Global mock for firebase/auth
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({ currentUser: null })),
  connectAuthEmulator: vi.fn(),
}));

// Global mock for firebase/storage
vi.mock('firebase/storage', () => ({
  getStorage: vi.fn(),
  connectStorageEmulator: vi.fn(),
}));

// Global mock for firebase/firestore
vi.mock('firebase/firestore', () => {
  class MockTimestamp {
    constructor(
      public seconds: number,
      public nanoseconds: number
    ) {}
    static now() {
      return new MockTimestamp(Date.now() / 1000, 0);
    }
    toDate() {
      return new Date(this.seconds * 1000);
    }
  }
  return {
    getFirestore: vi.fn(),
    connectFirestoreEmulator: vi.fn(),
    collection: vi.fn(),
    doc: vi.fn(),
    getDocs: vi.fn(),
    getDoc: vi.fn(),
    addDoc: vi.fn(),
    updateDoc: vi.fn(),
    deleteDoc: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    Timestamp: MockTimestamp,
  };
});

// Lightweight stand-ins for react-syntax-highlighter's prism styles
vi.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({
  oneLight: {},
  tomorrow: {},
}));

// Silence console methods during test runs to ensure clean test output.
// beforeEach, because `restoreMocks` puts every spy back before each test.
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
