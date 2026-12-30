import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import PostLoginAnimation from '../PostLoginAnimation';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('PostLoginAnimation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockUseAuth.mockReset();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('does not render without post-login navigation flag', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <PostLoginAnimation />
      </MemoryRouter>
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('does not render when user is unauthenticated even with flag', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    render(
      <MemoryRouter initialEntries={[{ pathname: '/dashboard', state: { showPostLoginAnimation: true } }]}>
        <PostLoginAnimation />
      </MemoryRouter>
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('renders exact static logo after login and auto-exits smoothly', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/dashboard', key: 'login-1', state: { showPostLoginAnimation: true } },
        ]}
      >
        <PostLoginAnimation />
      </MemoryRouter>
    );

    const overlay = screen.getByRole('status');
    expect(overlay).toBeInTheDocument();
    expect(screen.getByAltText('Sweety')).toHaveAttribute('src', '/sweety-logo.png');

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(overlay).toHaveClass('pla-exiting');

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('respects prefers-reduced-motion preference', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/dashboard', key: 'login-rm', state: { showPostLoginAnimation: true } },
        ]}
      >
        <PostLoginAnimation />
      </MemoryRouter>
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
