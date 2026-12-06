import React, { forwardRef, type ElementType, type ComponentPropsWithoutRef } from 'react';
import { Typography } from './Typography';

type PolymorphicComponentProps<C extends ElementType, Props = {}> = Props & {
  as?: ElementType;
} & Omit<ComponentPropsWithoutRef<C>, keyof Props | 'as'>;

type PolymorphicRef<C extends ElementType> = React.ComponentPropsWithRef<C>['ref'];

export interface TextBaseProps extends PolymorphicComponentProps<'span', {}> {
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  color?: 'primary' | 'secondary' | 'muted' | 'accent' | 'success' | 'warning' | 'danger' | 'inherit';
  align?: 'left' | 'center' | 'right';
  truncate?: boolean;
  selectable?: boolean;
}

const weightClasses = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const colorClasses = {
  primary: 'text-[var(--nova-text-primary)]',
  secondary: 'text-[var(--nova-text-secondary)]',
  muted: 'text-[var(--nova-text-muted)]',
  accent: 'text-[var(--nova-accent-color)]',
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  danger: 'text-red-400',
  inherit: 'text-inherit',
};

const alignClasses = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const TextBase = forwardRef<HTMLSpanElement, TextBaseProps>(
  ({ as: Component = 'span', weight = 'normal', color = 'primary', align = 'left', truncate = false, selectable = true, className = '', children, ...props }, ref) => {
    return (
      <Component
        ref={ref}
        className={`${weightClasses[weight]} ${colorClasses[color]} ${alignClasses[align]} ${truncate ? 'truncate' : ''} ${!selectable ? 'select-none' : ''} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
TextBase.displayName = 'TextBase';

export interface DisplayProps extends PolymorphicComponentProps<'h1', { size?: 'xl' | 'lg' | 'md' }> {}
export const Display = forwardRef<PolymorphicRef<'h1'>, DisplayProps>(
  ({ size = 'lg', as: Component = 'h1', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-display-${size} ${className}`} {...props}>{children}</Component>
  )
);
Display.displayName = 'Display';

export interface HeadingProps extends PolymorphicComponentProps<'h2', { level?: 1 | 2 | 3 | 4 }> {}
export const Heading = forwardRef<PolymorphicRef<'h2'>, HeadingProps>(
  ({ level = 2, as: Component, className = '', children, ...props }, ref) => {
    const Tag = Component ?? (['h1', 'h2', 'h3', 'h4'][level - 1] as 'h1' | 'h2' | 'h3' | 'h4');
    return <Tag ref={ref} className={`nova-heading-${level} ${className}`} {...props}>{children}</Tag>;
  }
);
Heading.displayName = 'Heading';

export interface TitleProps extends PolymorphicComponentProps<'h3', { size?: 'lg' | 'md' | 'sm' }> {}
export const Title = forwardRef<PolymorphicRef<'h3'>, TitleProps>(
  ({ size = 'md', as: Component = 'h3', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-title-${size} ${className}`} {...props}>{children}</Component>
  )
);
Title.displayName = 'Title';

export interface SubtitleProps extends PolymorphicComponentProps<'p', {}> {}
export const Subtitle = forwardRef<PolymorphicRef<'p'>, SubtitleProps>(
  ({ as: Component = 'p', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-subtitle ${className}`} {...props}>{children}</Component>
  )
);
Subtitle.displayName = 'Subtitle';

export interface BodyProps extends PolymorphicComponentProps<'p', { size?: 'lg' | 'md' | 'sm' }> {}
export const Body = forwardRef<PolymorphicRef<'p'>, BodyProps>(
  ({ size = 'md', as: Component = 'p', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-body-${size} ${className}`} {...props}>{children}</Component>
  )
);
Body.displayName = 'Body';

export interface CaptionProps extends PolymorphicComponentProps<'span', {}> {}
export const Caption = forwardRef<PolymorphicRef<'span'>, CaptionProps>(
  ({ as: Component = 'span', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-caption ${className}`} {...props}>{children}</Component>
  )
);
Caption.displayName = 'Caption';

export interface LabelProps extends PolymorphicComponentProps<'label', {}> {}
export const Label = forwardRef<PolymorphicRef<'label'>, LabelProps>(
  ({ as: Component = 'label', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-label ${className}`} {...props}>{children}</Component>
  )
);
Label.displayName = 'Label';

export interface OverlineProps extends PolymorphicComponentProps<'span', {}> {}
export const Overline = forwardRef<PolymorphicRef<'span'>, OverlineProps>(
  ({ as: Component = 'span', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-overline ${className}`} {...props}>{children}</Component>
  )
);
Overline.displayName = 'Overline';

export interface CodeProps extends PolymorphicComponentProps<'code', { block?: boolean }> {}
export const Code = forwardRef<PolymorphicRef<'code'>, CodeProps>(
  ({ block = false, as: Component = 'code', className = '', children, ...props }, ref) => {
    const Tag = block ? 'pre' : Component;
    return (
      <Tag ref={ref} className={`nova-code ${block ? 'nova-code-block' : 'nova-code-inline'} ${className}`} {...props}>{children}</Tag>
    );
  }
);
Code.displayName = 'Code';

export interface LinkProps extends PolymorphicComponentProps<'a', { variant?: 'default' | 'subtle' | 'accent' }> {}
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ variant = 'default', className = '', children, ...props }, ref) => {
    const variantClasses = { default: 'nova-link', subtle: 'nova-link-subtle', accent: 'nova-link-accent' };
    return <a ref={ref} className={`${variantClasses[variant]} ${className}`} {...props}>{children}</a>;
  }
);
Link.displayName = 'Link';

export interface TimestampProps extends TextBaseProps {}
export const Timestamp = forwardRef<HTMLSpanElement, TimestampProps>(
  ({ className = '', children, ...props }, ref) => (
    <TextBase ref={ref} as="time" className={`nova-timestamp ${className}`} color="muted" {...props}>{children}</TextBase>
  )
);
Timestamp.displayName = 'Timestamp';

export interface HintProps extends TextBaseProps {}
export const Hint = forwardRef<HTMLSpanElement, HintProps>(
  ({ className = '', children, ...props }, ref) => (
    <TextBase ref={ref} as="span" className={`nova-hint ${className}`} color="muted" weight="normal" {...props}>{children}</TextBase>
  )
);
Hint.displayName = 'Hint';

export interface ButtonTextProps extends TextBaseProps {
  size?: 'sm' | 'md';
}
export const ButtonText = forwardRef<HTMLSpanElement, ButtonTextProps>(
  ({ size = 'sm', className = '', children, ...props }, ref) => (
    <TextBase ref={ref} as="span" className={`nova-button-text nova-button-text-${size} ${className}`} weight="medium" {...props}>{children}</TextBase>
  )
);
ButtonText.displayName = 'ButtonText';

export interface BadgeTextProps extends TextBaseProps {
  size?: 'xs' | 'sm';
}
export const BadgeText = forwardRef<HTMLSpanElement, BadgeTextProps>(
  ({ size = 'xs', className = '', children, ...props }, ref) => (
    <TextBase ref={ref} as="span" className={`nova-badge-text nova-badge-text-${size} ${className}`} weight="medium" {...props}>{children}</TextBase>
  )
);
BadgeText.displayName = 'BadgeText';

export interface MonoProps extends TextBaseProps {
  size?: 'xs' | 'sm' | 'md';
}
export const Mono = forwardRef<HTMLElement, MonoProps>(
  ({ size = 'sm', className = '', children, ...props }, ref) => (
    <code ref={ref} className={`nova-code nova-code-inline nova-mono-${size} ${className}`} {...props}>{children}</code>
  )
);
Mono.displayName = 'Mono';

export interface HighlightProps extends TextBaseProps {}
export const Highlight = forwardRef<HTMLElement, HighlightProps>(
  ({ className = '', children, ...props }, ref) => (
    <mark ref={ref} className={`nova-highlight ${className}`} {...props}>{children}</mark>
  )
);
Highlight.displayName = 'Highlight';

export interface LeadProps extends PolymorphicComponentProps<'p', {}> {}
export const Lead = forwardRef<PolymorphicRef<'p'>, LeadProps>(
  ({ as: Component = 'p', className = '', children, ...props }, ref) => (
    <Component ref={ref} className={`nova-lead ${className}`} {...props}>{children}</Component>
  )
);
Lead.displayName = 'Lead';

export const Text = {
  display: Display,
  heading: Heading,
  title: Title,
  subtitle: Subtitle,
  body: Body,
  caption: Caption,
  label: Label,
  overline: Overline,
  code: Code,
  link: Link,
  timestamp: Timestamp,
  hint: Hint,
  button: ButtonText,
  badge: BadgeText,
  mono: Mono,
  highlight: Highlight,
  lead: Lead,
  base: TextBase,
};

export default Text;