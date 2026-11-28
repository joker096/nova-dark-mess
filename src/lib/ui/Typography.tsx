import React, { forwardRef, type HTMLAttributes, type ElementType, type ComponentPropsWithoutRef } from 'react';

/**
 * Unified typography components for consistent text styling across the app.
 * Uses CSS variables that respect the user's font-size setting.
 */

/* --------------------------------------------------------------------------
 * Helper type for polymorphic components
 * ----------------------------------------------------------------------- */
type PolymorphicComponentProps<C extends ElementType, Props = {}> = Props & {
  as?: ElementType;
} & Omit<ComponentPropsWithoutRef<C>, keyof Props | 'as'>;

type PolymorphicRef<C extends ElementType> = React.ComponentPropsWithRef<C>['ref'];

/* --------------------------------------------------------------------------
 * Display — largest headings (page titles, hero text)
 * ----------------------------------------------------------------------- */
export interface DisplayProps extends PolymorphicComponentProps<'h1', {
  size?: 'xl' | 'lg' | 'md';
}> {}

const Display = forwardRef<PolymorphicRef<'h1'>, DisplayProps>(
  ({ size = 'lg', as: Component = 'h1', className = '', children, ...props }, ref) => {
    const sizeClasses = {
      xl: 'nova-display-xl',
      lg: 'nova-display-lg',
      md: 'nova-display-md',
    };
    return (
      <Component
        ref={ref}
        className={`${sizeClasses[size]} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
Display.displayName = 'Display';

/* --------------------------------------------------------------------------
 * Heading — section headings (h1–h4)
 * ----------------------------------------------------------------------- */
export interface HeadingProps extends PolymorphicComponentProps<'h2', {
  level?: 1 | 2 | 3 | 4;
}> {}

const Heading = forwardRef<PolymorphicRef<'h2'>, HeadingProps>(
  ({ level = 2, as: Component, className = '', children, ...props }, ref) => {
    const levelClasses = {
      1: 'nova-heading-1',
      2: 'nova-heading-2',
      3: 'nova-heading-3',
      4: 'nova-heading-4',
    };
    const Tag = Component ?? (['h1', 'h2', 'h3', 'h4'][level - 1] as 'h1' | 'h2' | 'h3' | 'h4');
    return (
      <Tag
        ref={ref}
        className={`${levelClasses[level]} ${className}`}
        {...props}
      >
        {children}
      </Tag>
    );
  }
);
Heading.displayName = 'Heading';

/* --------------------------------------------------------------------------
 * Title — card/group titles, smaller than headings
 * ----------------------------------------------------------------------- */
export interface TitleProps extends PolymorphicComponentProps<'h3', {
  size?: 'lg' | 'md' | 'sm';
}> {}

const Title = forwardRef<PolymorphicRef<'h3'>, TitleProps>(
  ({ size = 'md', as: Component = 'h3', className = '', children, ...props }, ref) => {
    const sizeClasses = {
      lg: 'nova-title-lg',
      md: 'nova-title-md',
      sm: 'nova-title-sm',
    };
    // Allow any valid heading or text element
    return (
      <Component
        ref={ref}
        className={`${sizeClasses[size]} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
Title.displayName = 'Title';

/* --------------------------------------------------------------------------
 * Subtitle — secondary text under a title
 * ----------------------------------------------------------------------- */
export interface SubtitleProps extends PolymorphicComponentProps<'p', {}> {}

const Subtitle = forwardRef<PolymorphicRef<'p'>, SubtitleProps>(
  ({ as: Component = 'p', className = '', children, ...props }, ref) => (
    <Component
      ref={ref}
      className={`nova-subtitle ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
);
Subtitle.displayName = 'Subtitle';

/* --------------------------------------------------------------------------
 * Body — main body text
 * ----------------------------------------------------------------------- */
export interface BodyProps extends PolymorphicComponentProps<'p', {
  size?: 'lg' | 'md' | 'sm';
}> {}

const Body = forwardRef<PolymorphicRef<'p'>, BodyProps>(
  ({ size = 'md', as: Component = 'p', className = '', children, ...props }, ref) => {
    const sizeClasses = {
      lg: 'nova-body-lg',
      md: 'nova-body-md',
      sm: 'nova-body-sm',
    };
    return (
      <Component
        ref={ref}
        className={`${sizeClasses[size]} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
Body.displayName = 'Body';

/* --------------------------------------------------------------------------
 * Caption — small auxiliary text (timestamps, hints)
 * ----------------------------------------------------------------------- */
export interface CaptionProps extends PolymorphicComponentProps<'span', {}> {}

const Caption = forwardRef<PolymorphicRef<'span'>, CaptionProps>(
  ({ as: Component = 'span', className = '', children, ...props }, ref) => (
    <Component
      ref={ref}
      className={`nova-caption ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
);
Caption.displayName = 'Caption';

/* --------------------------------------------------------------------------
 * Label — form labels, small emphasized text
 * ----------------------------------------------------------------------- */
export interface LabelProps extends PolymorphicComponentProps<'label', {}> {}

const Label = forwardRef<PolymorphicRef<'label'>, LabelProps>(
  ({ as: Component = 'label', className = '', children, ...props }, ref) => (
    <Component
      ref={ref}
      className={`nova-label ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
);
Label.displayName = 'Label';

/* --------------------------------------------------------------------------
 * Overline — uppercase category labels
 * ----------------------------------------------------------------------- */
export interface OverlineProps extends PolymorphicComponentProps<'span', {}> {}

const Overline = forwardRef<PolymorphicRef<'span'>, OverlineProps>(
  ({ as: Component = 'span', className = '', children, ...props }, ref) => (
    <Component
      ref={ref}
      className={`nova-overline ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
);
Overline.displayName = 'Overline';

/* --------------------------------------------------------------------------
 * Code — inline code and code blocks
 * ----------------------------------------------------------------------- */
export interface CodeProps extends PolymorphicComponentProps<'code', {
  block?: boolean;
}> {}

const Code = forwardRef<PolymorphicRef<'code'>, CodeProps>(
  ({ block = false, as: Component = 'code', className = '', children, ...props }, ref) => {
    const Tag = block ? 'pre' : Component;
    return (
      <Tag
        ref={ref}
        className={`nova-code ${block ? 'nova-code-block' : 'nova-code-inline'} ${className}`}
        {...props}
      >
        {children}
      </Tag>
    );
  }
);
Code.displayName = 'Code';

/* --------------------------------------------------------------------------
 * Link — styled links
 * ----------------------------------------------------------------------- */
export interface LinkProps extends PolymorphicComponentProps<'a', {
  variant?: 'default' | 'subtle' | 'accent';
}> {}

const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ variant = 'default', className = '', children, ...props }, ref) => {
    const variantClasses = {
      default: 'nova-link',
      subtle: 'nova-link-subtle',
      accent: 'nova-link-accent',
    };
    return (
      <a
        ref={ref}
        className={`${variantClasses[variant]} ${className}`}
        {...props}
      >
        {children}
      </a>
    );
  }
);
Link.displayName = 'Link';

/* --------------------------------------------------------------------------
 * List — styled lists
 * ----------------------------------------------------------------------- */
export interface ListProps extends PolymorphicComponentProps<'ul', {
  type?: 'bullet' | 'numbered';
}> {}

const List = forwardRef<PolymorphicRef<'ul'>, ListProps>(
  ({ type = 'bullet', as: Component = 'ul', className = '', children, ...props }, ref) => {
    const Tag = type === 'numbered' ? 'ol' : Component;
    return (
      <Tag
        ref={ref}
        className={`nova-list ${className}`}
        {...props}
      >
        {children}
      </Tag>
    );
  }
);
List.displayName = 'List';

/* --------------------------------------------------------------------------
 * Export all as a single Typography namespace
 * ----------------------------------------------------------------------- */
export const Typography = {
  Display,
  Heading,
  Title,
  Subtitle,
  Body,
  Caption,
  Label,
  Overline,
  Code,
  Link,
  List,
};

export default Typography;