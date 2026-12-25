import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { badgeRecipe } from '@ispa-tech/element-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IBadge, IspaProvider } from '../src'

afterEach(cleanup)
const root = () => screen.getByText('Label')

describe('IBadge', () => {
  it('renders unknown and missing values as default and md', () => {
    const { rerender } = render(<IBadge variant="nope" size="xl">Label</IBadge>)
    expect(root().className).toBe('ispa-badge ispa-badge--default ispa-badge--md')
    rerender(<IBadge variant="constructor">Label</IBadge>)
    expect(root().className).toBe('ispa-badge ispa-badge--default ispa-badge--md')
  })

  it.each(Object.keys(badgeRecipe.variants.variant!))('has a class for the variant %s', (variant) => {
    render(<IBadge variant={variant}>Label</IBadge>)
    expect(root().classList).toContain(`ispa-badge--${variant}`)
  })

  it('draws a larger dot in a large badge', () => {
    const { rerender } = render(<IBadge dot>Label</IBadge>)
    expect(root().classList).toContain('ispa-badge--dot')
    expect(root().querySelector('.ispa-badge__dot')?.getAttribute('aria-hidden')).toBe('true')
    rerender(<IBadge dot size="lg">Label</IBadge>)
    expect(root().classList).toContain('ispa-badge--dot-lg')
    expect(root().classList).not.toContain('ispa-badge--dot')
  })

  it('has a remove button only when it is dismissible', () => {
    const { rerender } = render(<IBadge>Label</IBadge>)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<IBadge dismissible>Label</IBadge>)
    expect(screen.getByRole('button', { name: 'Remove' }).getAttribute('type')).toBe('button')
    expect(root().classList).toContain('ispa-badge--dismissible')
  })

  it('takes the text of the button from the provider', () => {
    render(<IspaProvider t={(key) => (key === 'ispa.badge.remove' ? 'Gỡ' : key)}><IBadge dismissible>Label</IBadge></IspaProvider>)
    expect(screen.getByRole('button', { name: 'Gỡ' })).toBeTruthy()
  })

  it('reports a press of the remove button once to each handler, and no press of the badge itself', () => {
    const onDismiss = vi.fn()
    const onClick = vi.fn()
    render(<IBadge dismissible onDismiss={onDismiss} onClick={onClick}>Label</IBadge>)
    fireEvent.click(root())
    expect(onClick).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button'))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('passes other attributes and the class name to the badge', () => {
    render(<IBadge id="status" className="mine" title="Paid today">Label</IBadge>)
    expect(root().id).toBe('status')
    expect(root().title).toBe('Paid today')
    expect(root().classList).toContain('mine')
  })
})
