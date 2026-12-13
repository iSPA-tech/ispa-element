import { describe, expect, it } from 'vitest'

describe('floating panels inside an open dialog', () => {
  it('select, tooltip and popconfirm open their panel inside the dialog, above its top layer', async () => {
    const { mount } = await import('@vue/test-utils')
    const { nextTick, h } = await import('vue')
    const { ISelect, ITooltip, IPopconfirm, IspaElement } = await import('../src/index.ts')
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.appendChild(dialog)
    const select = mount(ISelect, { props: { options: [{ value: 1, label: 'One' }] }, attachTo: dialog, global: { plugins: [IspaElement] } })
    await select.get('[data-part="selector"]').trigger('mousedown')
    await nextTick()
    expect(dialog.querySelector('[role="listbox"]')).not.toBeNull()
    // A tooltip opens after its trigger is on the page (hover, focus, or the page setting open later).
    const tip = mount(ITooltip, { props: { title: 'Hint', open: false }, slots: { default: () => h('button', 'B') }, attachTo: dialog, global: { plugins: [IspaElement] } })
    await tip.setProps({ open: true })
    await nextTick()
    expect(dialog.querySelector('[role="tooltip"]')).not.toBeNull()
    const confirm = mount(IPopconfirm, { props: { title: 'Sure?', open: false }, slots: { default: () => h('button', 'Delete') }, attachTo: dialog, global: { plugins: [IspaElement] } })
    await confirm.setProps({ open: true })
    await nextTick()
    expect(dialog.textContent).toContain('Sure?')
    for (const w of [select, tip, confirm]) w.unmount()
    dialog.remove()
  })
})
