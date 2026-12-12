/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MessageTextHighlight } from './MessageTextHighlight';

describe('MessageTextHighlight', () => {
  it('renders the text unchanged when there is no query match', () => {
    render(<MessageTextHighlight text="A regular message" query="missing" />);
    expect(screen.getByText('A regular message')).toBeInTheDocument();
    expect(document.querySelector('mark')).toBeNull();
  });

  it('highlights a case-insensitive match and preserves the surrounding text', () => {
    render(<MessageTextHighlight text="Hello NOVA messenger" query="nova" />);
    expect(screen.getByText('NOVA')).toBeInTheDocument();
    expect(screen.getByText('NOVA').tagName).toBe('MARK');
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText(' messenger')).toBeInTheDocument();
  });

  it('uses active emphasis when the message is the selected search result', () => {
    render(<MessageTextHighlight text="Search result" query="result" isActiveMessageMatch />);
    expect(screen.getByText('result')).toHaveClass('font-bold');
  });
});
