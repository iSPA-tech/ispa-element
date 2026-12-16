import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { ICollapse, ICollapsePanel, IForm, IFormItem, IInput, ITabPanel, ITabs, IspaElement } from '../src/index.ts'

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
function mountForm(template: string, setup: () => Record<string, unknown>) {
  const w = mount(
    { components: { IForm, IFormItem, IInput, ICollapse, ICollapsePanel, ITabs, ITabPanel }, setup, template },
    { attachTo: document.body, global: { plugins: [IspaElement] } },
  )
  wrappers.push(w)
  return w
}
const settle = async () => {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 0))
  await flushPromises()
}
const submit = async (w: ReturnType<typeof mountForm>) => {
  await w.get('form').trigger('submit')
  await settle()
}
const summary = (w: ReturnType<typeof mountForm>) => w.find('[data-part="summary"]')
const links = (w: ReturnType<typeof mountForm>) => w.findAll('[data-part="summary-link"]')

const basic = (extra = '') => `
  <IForm :model="model" :rules="rules" layout="vertical" name="signup" ${extra}>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="City" name="city"><IInput v-model="model.city" /></IFormItem>
    <IFormItem label="Note" name="note"><IInput v-model="model.note" /></IFormItem>
  </IForm>`
const basicSetup = () => ({ model: reactive({ title: '', city: '', note: '' }), rules: { title: [{ required: true }], city: [{ required: true, message: 'City is needed' }] } })

describe('IForm error summary', () => {
  it('is off by default: no box, and the focus goes to the first field in error', async () => {
    const w = mountForm(basic(), basicSetup)
    await submit(w)
    expect(summary(w).exists()).toBe(false)
    expect(document.activeElement?.id).toBe('signup_title')
  })

  it('shows nothing before a submit, then a box with a link for each field in error, in order', async () => {
    const w = mountForm(basic('error-summary'), basicSetup)
    expect(summary(w).exists()).toBe(false)
    await submit(w)
    const box = summary(w)
    expect(box.exists()).toBe(true)
    expect(box.get('[data-part="summary-title"]').text()).toBe('Please fix these fields')
    expect(links(w).map((l) => l.text())).toEqual(['Title', 'City'])
    expect(box.findAll('li').map((li) => li.text())).toEqual(['Title: Please enter Title', 'City: City is needed'])
    expect(links(w).map((l) => l.attributes('href'))).toEqual(['#signup_title', '#signup_city'])
    // The box comes first in the form.
    expect(w.get('form').element.firstElementChild).toBe(box.element)
  })

  it('moves the focus to the heading, which is not a tab stop', async () => {
    const w = mountForm(basic('error-summary'), basicSetup)
    await submit(w)
    const heading = w.get('[data-part="summary-title"]')
    expect(heading.attributes('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(heading.element)
    expect(box(w).attributes('aria-labelledby')).toBe(heading.attributes('id'))
  })

  it('a link focuses its field', async () => {
    const w = mountForm(basic('error-summary'), basicSetup)
    await submit(w)
    await links(w)[1]!.trigger('click')
    await settle()
    expect(document.activeElement?.id).toBe('signup_city')
  })

  it('follows the fields as they are fixed and disappears when none is left', async () => {
    const w = mountForm(basic('error-summary'), basicSetup)
    await submit(w)
    expect(links(w)).toHaveLength(2)
    await w.get('#signup_title').setValue('Hello')
    await settle()
    expect(links(w).map((l) => l.text())).toEqual(['City'])
    await w.get('#signup_city').setValue('Hanoi')
    await settle()
    expect(summary(w).exists()).toBe(false)
  })

  it('is gone after a successful submit', async () => {
    const w = mountForm(basic('error-summary'), basicSetup)
    await submit(w)
    await w.get('#signup_title').setValue('Hello')
    await w.get('#signup_city').setValue('Hanoi')
    await submit(w)
    expect(summary(w).exists()).toBe(false)
  })

  it('takes the heading from the t option', async () => {
    const w = mount(
      { components: { IForm, IFormItem, IInput }, setup: basicSetup, template: basic('error-summary') },
      { attachTo: document.body, global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.form.error-summary' ? 'Vui lòng sửa các mục sau' : fallback) }]] } },
    )
    wrappers.push(w)
    await w.get('form').trigger('submit')
    await settle()
    expect(w.get('[data-part="summary-title"]').text()).toBe('Vui lòng sửa các mục sau')
  })

  it('a field whose control has no id still gets a working link, with an id made from the form name and the path', async () => {
    const w = mountForm(
      `<IForm :model="model" :rules="rules" name="signup" error-summary>
        <IFormItem label="Nickname" :name="['profile', 'nick']"><input data-testid="plain" /></IFormItem>
      </IForm>`,
      () => ({ model: reactive({ profile: { nick: '' } }), rules: { 'profile.nick': [{ required: true }] } }),
    )
    await submit(w)
    const link = links(w)[0]!
    expect(link.attributes('href')).toBe('#signup-profile-nick')
    const plain = w.get('[data-testid="plain"]').element as HTMLInputElement
    expect(plain.id).toBe('')
    await link.trigger('click')
    await settle()
    expect(plain.id).toBe('signup-profile-nick')
    expect(document.activeElement).toBe(plain)
  })

  it('a form without a name uses ispa-form in that id', async () => {
    const w = mountForm(
      `<IForm :model="model" :rules="rules" error-summary>
        <IFormItem label="Nickname" name="nick"><input data-testid="plain" /></IFormItem>
      </IForm>`,
      () => ({ model: reactive({ nick: '' }), rules: { nick: [{ required: true }] } }),
    )
    await submit(w)
    expect(links(w)[0]!.attributes('href')).toBe('#ispa-form-nick')
  })

  it('a field in a closed collapse panel: the link opens the panel, then focuses the field', async () => {
    const w = mountForm(
      `<IForm :model="model" :rules="rules" name="f" error-summary>
        <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
        <ICollapse>
          <ICollapsePanel key="more" header="More" force-render>
            <IFormItem label="Slug" name="slug"><IInput v-model="model.slug" /></IFormItem>
          </ICollapsePanel>
        </ICollapse>
      </IForm>`,
      () => ({ model: reactive({ title: 'x', slug: '' }), rules: { slug: [{ required: true }] } }),
    )
    await settle()
    const content = w.get('[data-part="content-wrap"]')
    expect(content.attributes('hidden')).toBeDefined()
    await submit(w)
    expect(links(w).map((l) => l.text())).toEqual(['Slug'])
    await links(w)[0]!.trigger('click')
    await settle()
    expect(w.get('[data-part="content-wrap"]').attributes('hidden')).toBeUndefined()
    expect(w.get('button[aria-expanded]').attributes('aria-expanded')).toBe('true')
    expect(document.activeElement?.id).toBe('f_slug')
  })

  it('a field in an inactive tab: the link chooses the tab, then focuses the field', async () => {
    const w = mountForm(
      `<IForm :model="model" :rules="rules" name="f" error-summary>
        <ITabs v-model="tab">
          <ITabPanel key="a" tab="Profile"><IFormItem label="Name" name="name"><IInput v-model="model.name" /></IFormItem></ITabPanel>
          <ITabPanel key="b" tab="Billing"><IFormItem label="Card" name="card"><IInput v-model="model.card" /></IFormItem></ITabPanel>
        </ITabs>
      </IForm>`,
      () => ({ tab: ref('a'), model: reactive({ name: 'x', card: '' }), rules: { card: [{ required: true }] } }),
    )
    // Visit the second tab so its field exists, then go back to the first.
    const tabs = w.findAll('[role="tab"]')
    await tabs[1]!.trigger('click')
    await settle()
    await tabs[0]!.trigger('click')
    await settle()
    expect(w.findAll('[role="tabpanel"]')[1]!.attributes('hidden')).toBeDefined()
    await submit(w)
    expect(links(w).map((l) => l.text())).toEqual(['Card'])
    await links(w)[0]!.trigger('click')
    await settle()
    expect(w.findAll('[role="tab"]').map((t) => t.attributes('aria-selected'))).toEqual(['false', 'true'])
    expect(w.findAll('[role="tabpanel"]')[1]!.attributes('hidden')).toBeUndefined()
    expect(document.activeElement?.id).toBe('f_card')
  })

  it('an already open panel and the chosen tab stay as they are', async () => {
    const w = mountForm(
      `<ICollapse :model-value="['a']">
        <ICollapsePanel key="a" header="A"><input id="inside-a" /></ICollapsePanel>
        <ICollapsePanel key="b" header="B"><input id="inside-b" /></ICollapsePanel>
      </ICollapse>`,
      () => ({}),
    )
    document.getElementById('inside-a')!.dispatchEvent(new CustomEvent('ispa:reveal', { bubbles: true }))
    await settle()
    expect(w.findAll('button[aria-expanded]').map((b) => b.attributes('aria-expanded'))).toEqual(['true', 'false'])
  })
})

const box = (w: ReturnType<typeof mountForm>) => w.get('[data-part="summary"]')
