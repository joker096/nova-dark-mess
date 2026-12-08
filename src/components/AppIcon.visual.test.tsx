/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { AppIcon } from './AppIcon';

function svgClass(svg: SVGElement | null): string {
  return svg ? (svg.getAttribute('class') ?? '') : '';
}

describe('AppIcon visual snapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders dark variant svg with near-black primary and rose accent', () => {
    const { container } = render(<AppIcon size={24} variant="dark" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('viewBox', '-2 -19 213 213');
    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveAttribute('height', '24');
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', 'Mess&Anger icon');
    const paths = container.querySelectorAll('path');
    expect(paths[0]).toHaveAttribute('fill', '#0B0C10');
    expect(paths[1]).toHaveAttribute('fill', '#E11D48');
    expect(svg.querySelector('title')?.textContent).toBe('Mess&Anger');
  });

  it('renders light variant svg with white primary and rose accent', () => {
    const { container } = render(<AppIcon variant="light" />);
    const paths = container.querySelectorAll('path');
    expect(paths[0]).toHaveAttribute('fill', '#FFFFFF');
    expect(paths[1]).toHaveAttribute('fill', '#E11D48');
  });

  it('supports a solid brand backplate for mixed or photographic backgrounds', () => {
    const { container } = render(<AppIcon variant="dark" surface="brand" />);
    expect(container.querySelector('rect')).toHaveAttribute('fill', '#881337');
    expect(container.querySelector('path')).toHaveAttribute('fill', '#FFFFFF');
  });

  it('uses a white foreground on a dark surface', () => {
    const { container } = render(<AppIcon variant="dark" surface="dark" />);
    expect(container.querySelector('rect')).toHaveAttribute('fill', '#0B0C10');
    expect(container.querySelector('path')).toHaveAttribute('fill', '#FFFFFF');
  });

  it('uses a near-black foreground on a light surface', () => {
    const { container } = render(<AppIcon variant="light" surface="light" />);
    expect(container.querySelector('rect')).toHaveAttribute('fill', '#FFFFFF');
    expect(container.querySelector('path')).toHaveAttribute('fill', '#0B0C10');
  });

  it('keeps the default mark transparent for flexible placement', () => {
    const { container } = render(<AppIcon />);
    expect(container.querySelector('rect')).toBeNull();
  });

  it('applies custom size attribute', () => {
    const { container } = render(<AppIcon size={48} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('width', '48');
    expect(svg).toHaveAttribute('height', '48');
  });

  it('applies custom className', () => {
    const { container } = render(<AppIcon className="my-icon" />);
    const svg = container.querySelector('svg')!;
    expect(svgClass(svg)).toContain('my-icon');
  });
});
