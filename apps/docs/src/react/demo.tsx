// The Vue button and input as plain markup, so that the React examples look like the Vue ones: they have no React version yet.
import type { ButtonHTMLAttributes, InputHTMLAttributes } from 'react'

const BUTTON =
  'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all rounded-md expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const SIZE = { xs: 'px-2 py-1 text-xs', sm: 'px-2.5 py-1.5 text-xs', base: 'h-8 px-3 text-sm', md: 'px-3 py-2 text-sm' }
const LOOK = {
  ghost: 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent',
  default: 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover',
  primary: 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent depth:shadow-soft depth:hover:shadow-lift',
  danger: 'bg-danger-soft text-danger-ink inset-ring-transparent hover:opacity-90',
}

export function DemoButton({ size = 'sm', look = 'default', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { size?: keyof typeof SIZE; look?: keyof typeof LOOK }) {
  return <button type="button" {...rest} className={`${BUTTON} ${SIZE[size]} ${LOOK[look]}`} />
}

export function DemoInput({ className = 'w-full', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className={`inline-flex h-8 min-w-0 items-stretch align-middle text-sm ${className}`}>
      <span className="relative flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-surface px-[11px] text-ink inset-ring inset-ring-border-strong has-[:focus-visible]:inset-ring-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus" data-focus-ring="">
        <input {...rest} type="text" className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint" />
      </span>
    </span>
  )
}
