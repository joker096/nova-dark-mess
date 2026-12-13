/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChatTimelineDivider } from './ChatTimelineDivider';

describe('ChatTimelineDivider', () => {
  it('renders a date separator', () => {
    render(<ChatTimelineDivider kind="date" label="Today" />);
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.queryByTestId('unread-divider')).not.toBeInTheDocument();
  });

  it('renders an accessible unread marker', () => {
    render(<ChatTimelineDivider kind="unread" label="Unread messages" />);
    expect(screen.getByTestId('unread-divider')).toHaveTextContent('Unread messages');
  });
});
