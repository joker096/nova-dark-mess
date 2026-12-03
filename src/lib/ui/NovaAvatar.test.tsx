/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders image avatar when src provided', () => {
    render(<Avatar src="https://example.com/avatar.jpg" name="Katie" />);
    const img = screen.getByAltText('Katie');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.jpg');
  });

  it('renders fallback initials when no src', () => {
    render(<Avatar name="Katie Rogers" />);
    expect(screen.getByText('KR')).toBeInTheDocument();
  });

  it('renders question mark when no name and no src', () => {
    render(<Avatar />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('applies size classes', () => {
    render(<Avatar name="K" size="xl" />);
    const avatar = screen.getByTestId('avatar-wrapper');
    expect(avatar).toHaveStyle({ width: '80px', height: '80px' });
  });

  it('applies sm size', () => {
    render(<Avatar name="K" size="sm" />);
    const avatar = screen.getByTestId('avatar-wrapper');
    expect(avatar).toHaveStyle({ width: '32px', height: '32px' });
  });

  it('shows online status dot', () => {
    render(<Avatar name="K" status="online" showStatus />);
    const statusDot = screen.getByLabelText('Status: online');
    expect(statusDot).toBeInTheDocument();
    expect(statusDot).toHaveStyle({ backgroundColor: 'var(--nova-online)' });
  });

  it('shows away status dot', () => {
    render(<Avatar name="K" status="away" showStatus />);
    const statusDot = screen.getByLabelText('Status: away');
    expect(statusDot).toBeInTheDocument();
    expect(statusDot).toHaveStyle({ backgroundColor: 'var(--nova-warning)' });
  });

  it('does not show status dot when showStatus is explicitly false', () => {
    render(<Avatar name="K" status="online" showStatus={false} />);
    expect(screen.queryByLabelText('Status: online')).toBeNull();
  });

  it('does not show offline status dot by default', () => {
    render(<Avatar name="K" status="offline" />);
    expect(screen.queryByLabelText('Status: offline')).toBeNull();
  });

  it('applies custom className', () => {
    render(<Avatar name="K" className="my-avatar" />);
    const avatar = screen.getByTestId('avatar-wrapper');
    expect(avatar).toHaveClass('my-avatar');
  });

  it('forwards ref to wrapper div element', () => {
    const ref = vi.fn();
    render(<Avatar ref={ref} src="https://example.com/a.jpg" name="K" />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });

  it('generates single initial for single-word name', () => {
    render(<Avatar name="Katie" />);
    expect(screen.getByText('K')).toBeInTheDocument();
  });
});
