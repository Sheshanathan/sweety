import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { vi } from 'vitest';
import PostLoginAnimation, {
  armPostLoginAnimation,
  clearPostLoginAnimation,
} from '../PostLoginAnimation';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('PostLoginAnimation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockUseAuth.mockReset();
    clearPostLoginAnimation();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
  });

  afterEach(() => {
    clearPostLoginAnimation();
    vi.useRealTimers();
  });

  test('does not render when flag is not armed', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    render(<PostLoginAnimation />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('does not render while unauthenticated even when armed', () => {
    armPostLoginAnimation();
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    render(<PostLoginAnimation />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('renders exact static logo after authentication flips true and clears flag on finish', () => {
    armPostLoginAnimation();
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    const { rerender } = render(<PostLoginAnimation />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    rerender(<PostLoginAnimation />);

    const overlay = screen.getByRole('status');
    expect(overlay).toBeInTheDocument();
    expect(screen.getByAltText('Sweety')).toHaveAttribute('src', '/sweety-logo.png');
    expect(screen.getByText('Preparing your readings…')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(overlay).toHaveClass('pla-exiting');

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('sweety_post_login_anim')).toBeNull();
  });

  test('shows doctor-specific caption for doctor accounts', () => {
    armPostLoginAnimation();
    mockUseAuth.mockReturnValue({ isAuthenticated: true, user: { role: 'DOCTOR' } });
    render(<PostLoginAnimation />);
    expect(screen.getByText('Preparing your patients…')).toBeInTheDocument();
  });

  test('respects prefers-reduced-motion and clears flag immediately', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    armPostLoginAnimation();
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    render(<PostLoginAnimation />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('sweety_post_login_anim')).toBeNull();
  });
});
