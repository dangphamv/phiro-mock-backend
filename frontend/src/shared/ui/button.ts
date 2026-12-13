/**
 * Button styles shared by <button> and <Link>, so actions look the same whatever element they are.
 */
export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'danger' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-walnut text-canvas hover:bg-walnut-600 font-semibold',
  dark: 'bg-ink text-canvas hover:bg-ink/85',
  outline: 'border border-line bg-surface text-ink hover:bg-sand',
  danger: 'border border-clay/40 text-clay hover:bg-clay-50',
  ghost: 'text-walnut hover:underline',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'h-11 px-5 text-sm',
}

export function buttonClass(variant: ButtonVariant = 'outline', size: ButtonSize = 'md', extra = ''): string {
  return `${BASE} ${VARIANTS[variant]} ${variant === 'ghost' ? 'text-sm' : SIZES[size]} ${extra}`.trim()
}
