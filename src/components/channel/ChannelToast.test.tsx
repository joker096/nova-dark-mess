/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChannelToast } from './ChannelToast';

describe('ChannelToast', () => {
  it('renders no toast when there is no message', () => {
    const { container } = render(<ChannelToast message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('announces a visible message accessibly', () => {
    render(<ChannelToast message="Link copied" />);
    expect(screen.getByRole('status')).toHaveTextContent('Link copied');
    expect(screen.getByTestId('channel-toast')).toHaveAttribute('aria-live', 'polite');
  });
});
