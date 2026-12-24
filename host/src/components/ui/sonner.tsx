import * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '@/theme/ThemeProvider';

type SonnerStyle = React.CSSProperties & Record<`--${string}`, string>;

const sonnerStyle: SonnerStyle = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--success-bg': 'var(--success-soft)',
  '--success-text': 'var(--success-soft-foreground)',
  '--success-border': 'var(--success-border)',
  '--error-bg': 'var(--destructive-soft)',
  '--error-text': 'var(--destructive-soft-foreground)',
  '--error-border': 'var(--destructive-border)',
  '--info-bg': 'var(--primary-soft)',
  '--info-text': 'var(--primary-soft-foreground)',
  '--info-border': 'var(--primary-soft)',
  '--warning-bg': 'var(--warning-soft)',
  '--warning-text': 'var(--warning-soft-foreground)',
  '--warning-border': 'var(--warning-border)',
  '--border-radius': '1rem',
};

function Toaster({ className, toastOptions, style, ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      data-slot="sonner"
      position="bottom-right"
      closeButton
      richColors
      className={className}
      style={{ ...sonnerStyle, ...style }}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast: 'rounded-2xl font-sans shadow-lg',
          description: 'text-muted-foreground',
          actionButton: 'rounded-full bg-primary text-primary-foreground',
          cancelButton: 'rounded-full bg-surface-block text-muted-foreground',
          closeButton: 'rounded-full border-border bg-surface-card text-muted-foreground',
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
