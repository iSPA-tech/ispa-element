import { afterEach, describe, expect, it } from 'vitest'
import './dialog-polyfill.ts'
import { confirmDialog } from '../src/confirm.ts'
import { notify } from '../src/notification.ts'
import { flush } from './alpine.ts'
import { uiString } from '../src/strings.ts'

afterEach(() => {
  document.body.innerHTML = ''
  document.head.innerHTML = ''
  delete document.documentElement.dataset.ispaStrings
})

const tag = (json: string) => {
  const script = document.createElement('script')
  script.type = 'application/json'
  script.dataset.ispaStrings = ''
  script.textContent = json
  document.head.append(script)
}

describe('page strings for UI that JavaScript builds', () => {
  it('uiString reads the JSON of the <script data-ispa-strings> tag, and falls back to English', () => {
    expect(uiString('confirm.ok', 'OK')).toBe('OK')
    tag('{"confirm.ok":"Đồng ý"}')
    expect(uiString('confirm.ok', 'OK')).toBe('Đồng ý')
    expect(uiString('confirm.cancel', 'Cancel')).toBe('Cancel')
  })

  it('the <html data-ispa-strings> attribute still works when there is no tag', () => {
    document.documentElement.dataset.ispaStrings = '{"confirm.ok":"Oui"}'
    expect(uiString('confirm.ok', 'OK')).toBe('Oui')
  })

  it('the tag wins over the attribute, and a broken tag leaves the attribute and the fallback', () => {
    document.documentElement.dataset.ispaStrings = '{"confirm.ok":"Oui"}'
    tag('{"confirm.ok":"Đồng ý"}')
    expect(uiString('confirm.ok', 'OK')).toBe('Đồng ý')
    document.head.innerHTML = ''
    tag('not json')
    expect(uiString('confirm.ok', 'OK')).toBe('Oui')
    expect(uiString('confirm.cancel', 'Cancel')).toBe('Cancel')
  })

  it('$ispaConfirm uses the strings from the script tag for OK and Cancel', async () => {
    tag('{"confirm.ok":"Đồng ý","confirm.cancel":"Hủy"}')
    const answer = confirmDialog({ title: 'Xóa bài viết?' })
    await flush()
    const dialog = document.querySelector<HTMLDialogElement>('dialog[role="alertdialog"]')!
    expect(dialog.querySelector('[data-part="ok"]')!.textContent).toBe('Đồng ý')
    expect(dialog.querySelector('[data-part="cancel"]')!.textContent).toBe('Hủy')
    dialog.querySelector<HTMLElement>('[data-part="cancel"]')!.click()
    await expect(answer).resolves.toBe(false)
  })

  it('a notification names its dismiss button from the script tag', async () => {
    tag('{"notification.dismiss":"Đóng thông báo"}')
    notify.info({ message: 'Đã lưu', key: 'saved' })
    await flush()
    expect(document.querySelector('[aria-label="Đóng thông báo"]')).not.toBeNull()
    notify.dismiss('saved')
  })
})
