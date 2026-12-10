import { memo, type ButtonHTMLAttributes } from 'react';

import { FOCUS_RING } from './focus-ring';

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'className'
> {
  readonly variant?: ButtonVariant;
}

const VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-accent-strong text-on-accent hover:bg-accent-strong/90',
  secondary: 'bg-surface text-ink hover:bg-placeholder',
};

function ButtonComponent({ variant = 'secondary', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${FOCUS_RING}`}
      {...props}
    />
  );
}

export const Button = memo(ButtonComponent);
