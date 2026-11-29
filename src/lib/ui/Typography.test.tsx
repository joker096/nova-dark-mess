/// <reference types="vitest/globals" />

import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Typography } from './Typography';

describe('Typography', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Display', () => {
    it('renders as h1 by default', () => {
      render(<Typography.Display>Page Title</Typography.Display>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el).toBeInTheDocument();
      expect(el).toHaveTextContent('Page Title');
    });

    it('applies size xl', () => {
      render(<Typography.Display size="xl">Title</Typography.Display>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el.className).toContain('nova-display-xl');
    });

    it('applies size lg', () => {
      render(<Typography.Display size="lg">Title</Typography.Display>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el.className).toContain('nova-display-lg');
    });

    it('applies size md', () => {
      render(<Typography.Display size="md">Title</Typography.Display>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el.className).toContain('nova-display-md');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Display as="div">Custom</Typography.Display>);
      const el = screen.getByText('Custom');
      expect(el.tagName).toBe('DIV');
    });

    it('forwards className', () => {
      render(<Typography.Display className="custom-class">Title</Typography.Display>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el.className).toContain('custom-class');
    });
  });

  describe('Heading', () => {
    it('renders as h2 by default', () => {
      render(<Typography.Heading>Section</Typography.Heading>);
      const el = screen.getByRole('heading', { level: 2 });
      expect(el).toBeInTheDocument();
    });

    it('renders level 1 as h1', () => {
      render(<Typography.Heading level={1}>H1</Typography.Heading>);
      const el = screen.getByRole('heading', { level: 1 });
      expect(el.tagName).toBe('H1');
    });

    it('renders level 3 as h3', () => {
      render(<Typography.Heading level={3}>H3</Typography.Heading>);
      const el = screen.getByRole('heading', { level: 3 });
      expect(el.tagName).toBe('H3');
    });

    it('renders level 4 as h4', () => {
      render(<Typography.Heading level={4}>H4</Typography.Heading>);
      const el = screen.getByRole('heading', { level: 4 });
      expect(el.tagName).toBe('H4');
    });

    it('applies level classes', () => {
      render(<Typography.Heading level={2}>H2</Typography.Heading>);
      const el = screen.getByRole('heading', { level: 2 });
      expect(el.className).toContain('nova-heading-2');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Heading as="div" level={2}>Custom</Typography.Heading>);
      const el = screen.getByText('Custom');
      expect(el.tagName).toBe('DIV');
    });
  });

  describe('Title', () => {
    it('renders as h3 by default', () => {
      render(<Typography.Title>Card Title</Typography.Title>);
      const el = screen.getByRole('heading', { level: 3 });
      expect(el).toBeInTheDocument();
    });

    it('applies size lg', () => {
      render(<Typography.Title size="lg">Large</Typography.Title>);
      const el = screen.getByRole('heading', { level: 3 });
      expect(el.className).toContain('nova-title-lg');
    });

    it('applies size md', () => {
      render(<Typography.Title size="md">Medium</Typography.Title>);
      const el = screen.getByRole('heading', { level: 3 });
      expect(el.className).toContain('nova-title-md');
    });

    it('applies size sm', () => {
      render(<Typography.Title size="sm">Small</Typography.Title>);
      const el = screen.getByRole('heading', { level: 3 });
      expect(el.className).toContain('nova-title-sm');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Title as="span">Inline</Typography.Title>);
      const el = screen.getByText('Inline');
      expect(el.tagName).toBe('SPAN');
    });
  });

  describe('Subtitle', () => {
    it('renders as p by default', () => {
      render(<Typography.Subtitle>Subtitle</Typography.Subtitle>);
      const el = screen.getByText('Subtitle');
      expect(el.tagName).toBe('P');
      expect(el.className).toContain('nova-subtitle');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Subtitle as="h4">Heading</Typography.Subtitle>);
      const el = screen.getByRole('heading', { level: 4 });
      expect(el.tagName).toBe('H4');
    });
  });

  describe('Body', () => {
    it('renders as p by default with md size', () => {
      render(<Typography.Body>Body text</Typography.Body>);
      const el = screen.getByText('Body text');
      expect(el.tagName).toBe('P');
      expect(el.className).toContain('nova-body-md');
    });

    it('applies size sm', () => {
      render(<Typography.Body size="sm">Small</Typography.Body>);
      const el = screen.getByText('Small');
      expect(el.className).toContain('nova-body-sm');
    });

    it('applies size lg', () => {
      render(<Typography.Body size="lg">Large</Typography.Body>);
      const el = screen.getByText('Large');
      expect(el.className).toContain('nova-body-lg');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Body as="div">Div body</Typography.Body>);
      const el = screen.getByText('Div body');
      expect(el.tagName).toBe('DIV');
    });
  });

  describe('Caption', () => {
    it('renders as span by default', () => {
      render(<Typography.Caption>Caption text</Typography.Caption>);
      const el = screen.getByText('Caption text');
      expect(el.tagName).toBe('SPAN');
      expect(el.className).toContain('nova-caption');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Caption as="p">Paragraph</Typography.Caption>);
      const el = screen.getByText('Paragraph');
      expect(el.tagName).toBe('P');
    });
  });

  describe('Label', () => {
    it('renders as label by default', () => {
      render(<Typography.Label>Form label</Typography.Label>);
      const el = screen.getByText('Form label');
      expect(el.tagName).toBe('LABEL');
      expect(el.className).toContain('nova-label');
    });

    it('renders as button via as prop', () => {
      render(<Typography.Label as="button">Click</Typography.Label>);
      const el = screen.getByRole('button');
      expect(el).toBeInTheDocument();
      expect(el).toHaveTextContent('Click');
    });

    it('renders as custom element', () => {
      render(<Typography.Label as="span">Span</Typography.Label>);
      const el = screen.getByText('Span');
      expect(el.tagName).toBe('SPAN');
    });
  });

  describe('Overline', () => {
    it('renders as span by default', () => {
      render(<Typography.Overline>OVERLINE</Typography.Overline>);
      const el = screen.getByText('OVERLINE');
      expect(el.tagName).toBe('SPAN');
      expect(el.className).toContain('nova-overline');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Overline as="p">Badge</Typography.Overline>);
      const el = screen.getByText('Badge');
      expect(el.tagName).toBe('P');
    });
  });

  describe('Code', () => {
    it('renders as code by default', () => {
      render(<Typography.Code>code()</Typography.Code>);
      const el = screen.getByText('code()');
      expect(el.tagName).toBe('CODE');
      expect(el.className).toContain('nova-code');
    });

    it('renders as pre when block', () => {
      render(<Typography.Code block>block code</Typography.Code>);
      const el = screen.getByText('block code');
      expect(el.tagName).toBe('PRE');
      expect(el.className).toContain('nova-code-block');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.Code as="span">inline</Typography.Code>);
      const el = screen.getByText('inline');
      expect(el.tagName).toBe('SPAN');
    });
  });

  describe('Link', () => {
    it('renders as a by default', () => {
      render(<Typography.Link href="/test">Link</Typography.Link>);
      const el = screen.getByRole('link');
      expect(el).toBeInTheDocument();
      expect(el).toHaveAttribute('href', '/test');
      expect(el.tagName).toBe('A');
    });

    it('applies variant classes', () => {
      render(<Typography.Link variant="subtle" href="#">Subtle</Typography.Link>);
      const el = screen.getByRole('link');
      expect(el.className).toContain('nova-link-subtle');
    });

    it('applies variant accent', () => {
      render(<Typography.Link variant="accent" href="#">Accent</Typography.Link>);
      const el = screen.getByRole('link');
      expect(el.className).toContain('nova-link-accent');
    });

    it('forwards target and rel', () => {
      render(<Typography.Link href="https://example.com" target="_blank" rel="noopener">External</Typography.Link>);
      const el = screen.getByRole('link');
      expect(el).toHaveAttribute('target', '_blank');
      expect(el).toHaveAttribute('rel', 'noopener');
    });
  });

  describe('List', () => {
    it('renders ul by default', () => {
      render(
        <Typography.List>
          <li>Item 1</li>
          <li>Item 2</li>
        </Typography.List>
      );
      const el = screen.getByRole('list');
      expect(el.tagName).toBe('UL');
      expect(el.className).toContain('nova-list');
    });

    it('renders ol when ordered', () => {
      render(
        <Typography.List type="numbered">
          <li>First</li>
        </Typography.List>
      );
      const el = screen.getByRole('list');
      expect(el.tagName).toBe('OL');
    });

    it('renders as custom element via as prop', () => {
      render(<Typography.List as="div"><div>Item</div></Typography.List>);
      const el = screen.getByText('Item');
      expect(el.parentElement?.tagName).toBe('DIV');
    });
  });

  describe('Polymorphic ref forwarding', () => {
    it('forwards ref to Display', () => {
      const ref = vi.fn();
      render(<Typography.Display ref={ref}>Title</Typography.Display>);
      expect(ref).toHaveBeenCalled();
    });

    it('forwards ref to Title', () => {
      const ref = vi.fn();
      render(<Typography.Title ref={ref}>Title</Typography.Title>);
      expect(ref).toHaveBeenCalled();
    });

    it('forwards ref to Body', () => {
      const ref = vi.fn();
      render(<Typography.Body ref={ref}>Body</Typography.Body>);
      expect(ref).toHaveBeenCalled();
    });
  });

  describe('CSS variable usage', () => {
    it('components use nova-* utility classes', () => {
      render(
        <div>
          <Typography.Display>D</Typography.Display>
          <Typography.Heading>H</Typography.Heading>
          <Typography.Title>T</Typography.Title>
          <Typography.Subtitle>S</Typography.Subtitle>
          <Typography.Body>B</Typography.Body>
          <Typography.Caption>C</Typography.Caption>
          <Typography.Label>L</Typography.Label>
          <Typography.Overline>O</Typography.Overline>
          <Typography.Code>X</Typography.Code>
          <Typography.Link href="#">K</Typography.Link>
          <Typography.List><li>I</li></Typography.List>
        </div>
      );

      expect(screen.getByRole('heading', { level: 1 }).className).toContain('nova-display');
      expect(screen.getByRole('heading', { level: 2 }).className).toContain('nova-heading');
      expect(screen.getByRole('heading', { level: 3 }).className).toContain('nova-title');
      expect(screen.getByText('S').className).toContain('nova-subtitle');
      expect(screen.getByText('B').className).toContain('nova-body');
      expect(screen.getByText('C').className).toContain('nova-caption');
      expect(screen.getByText('L').className).toContain('nova-label');
      expect(screen.getByText('O').className).toContain('nova-overline');
      expect(screen.getByText('X').className).toContain('nova-code');
      expect(screen.getByRole('link').className).toContain('nova-link');
      expect(screen.getByRole('list').className).toContain('nova-list');
    });
  });
});