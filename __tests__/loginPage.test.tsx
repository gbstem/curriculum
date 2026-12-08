import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../app/login/page';

// Mock useRouter/useSearchParams from next/navigation
const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  useSearchParams: () => mockSearchParams,
}));

describe('LoginPage component', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('renders login form correctly', () => {
    render(<LoginPage />);

    expect(screen.getByText('gbSTEM Curriculum Access')).toBeInTheDocument();
    expect(screen.getByLabelText('Role')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Access Curriculum/i })).toBeInTheDocument();
  });

  it('submits login request successfully and redirects', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ username: 'editor', role: 'editor', isLoggedIn: true }),
    });

    render(<LoginPage />);

    const roleSelect = screen.getByLabelText('Role');
    const passwordInput = screen.getByLabelText('Password');

    fireEvent.change(roleSelect, { target: { value: 'editor' } });
    fireEvent.change(passwordInput, { target: { value: 'editor-pass' } });

    fireEvent.click(screen.getByRole('button', { name: /Access Curriculum/i }));

    expect(global.fetch).toHaveBeenCalledWith('/api/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'editor',
        password: 'editor-pass',
      }),
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/');
    });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it('redirects to the ?redirect destination after a successful login', async () => {
    mockSearchParams = new URLSearchParams('redirect=%2Fcs%2Fscratch1A');
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ username: 'viewer', role: 'viewer', isLoggedIn: true }),
    });

    render(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: /Access Curriculum/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/cs/scratch1A');
    });
  });

  it('ignores a protocol-relative ?redirect destination and falls back to home', async () => {
    mockSearchParams = new URLSearchParams('redirect=%2F%2Fevil.example.com');
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ username: 'viewer', role: 'viewer', isLoggedIn: true }),
    });

    render(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: /Access Curriculum/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/');
    });
  });

  it('handles failed login and displays error message', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Incorrect password' }),
    });

    render(<LoginPage />);

    const passwordInput = screen.getByLabelText('Password');
    fireEvent.change(passwordInput, { target: { value: 'wrong-pass' } });

    fireEvent.click(screen.getByRole('button', { name: /Access Curriculum/i }));

    expect(await screen.findByText('Incorrect password')).toBeInTheDocument();
  });
});
