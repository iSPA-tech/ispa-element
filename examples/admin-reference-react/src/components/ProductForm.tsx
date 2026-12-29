// Create or edit one product. Used in the dialog of the list and on the full page.
// The React package has no form component, so the rules, the asynchronous check and the submit are written here.
import { IAlert, IButton, IFormItem, IInput, IInputNumber, IResult, ISegmented, ISelect, ISkeleton, ITextarea } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { api } from '../api'
import { blankProduct, CATEGORY_OPTIONS, MESSAGES, SKU_PATTERN, STATUS_OPTIONS, type Category, type Product, type ProductInput, type Status } from '../domain'
import { FieldError } from '../fake-api'
import { useLoader } from '../use-loader'

type Errors = Partial<Record<keyof ProductInput, string>>

function check(model: ProductInput): Errors {
  const errors: Errors = {}
  if (!model.name.trim()) errors.name = MESSAGES.nameRequired
  if (!model.sku) errors.sku = MESSAGES.skuRequired
  else if (!SKU_PATTERN.test(model.sku)) errors.sku = MESSAGES.skuPattern
  if (!model.category) errors.category = MESSAGES.categoryRequired
  if (model.price === null) errors.price = MESSAGES.priceRequired
  if (model.stock === null) errors.stock = MESSAGES.stockRequired
  return errors
}

/** The message of the server-side uniqueness check, or nothing. */
async function skuProblem(sku: string, id: string | null) {
  try {
    return (await api.skuTaken(sku, id)) ? MESSAGES.skuTaken : undefined
  } catch {
    return MESSAGES.skuUnchecked
  }
}

type Props = {
  /** `null` makes a new product. */
  productId: string | null
  /** Prefixes the ids of the controls. */
  name: string
  /** Move the focus to the first field once it is there, as a dialog should. */
  autoFocus?: boolean
  /** Set while a save is on its way. */
  busy?: RefObject<boolean>
  onSaved: (product: Product) => void
  onCancel: () => void
}

export function ProductForm({ productId, name, autoFocus, busy, onSaved, onCancel }: Props) {
  const found = useLoader(productId ?? '', () => (productId === null ? Promise.resolve(blankProduct()) : api.get(productId)))

  if (found.loading) return <ISkeleton lines={8} />
  if (found.failed) {
    return (
      <IResult
        status="error"
        title="The product did not load"
        extra={
          <>
            <IButton onClick={onCancel}>Cancel</IButton>
            <IButton variant="primary" onClick={() => void found.reload()}>
              Retry
            </IButton>
          </>
        }
      />
    )
  }
  if (!found.data) {
    return (
      <IResult
        status="404"
        title="Product not found"
        subTitle="It may have been deleted."
        extra={
          <IButton variant="primary" onClick={onCancel}>
            Back to products
          </IButton>
        }
      />
    )
  }
  return <Fields initial={found.data} productId={productId} name={name} autoFocus={autoFocus} busy={busy} onSaved={onSaved} onCancel={onCancel} />
}

function Fields({ initial, productId, name, autoFocus, busy, onSaved, onCancel }: Props & { initial: ProductInput }) {
  const [model, setModel] = useState<ProductInput>(() => {
    const { name, sku, category, price, stock, status, description } = initial
    return { name, sku, category, price, stock, status, description }
  })
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  /** The same as `saving`, readable by a second press that comes before the redraw. */
  const sending = useRef(false)
  const [saveError, setSaveError] = useState('')
  const form = useRef<HTMLFormElement>(null)
  /** Raised to move the focus to the first field in error once it is marked. */
  const [refusals, setRefusals] = useState(0)
  const checks = useRef(0)

  useEffect(() => {
    if (autoFocus) form.current?.querySelector('input')?.focus()
  }, [autoFocus])
  useEffect(() => {
    if (refusals) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [refusals])

  function set<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    const next = { ...model, [key]: value }
    setModel(next)
    // A message goes away, or changes, with the value it is about.
    setErrors((last) => {
      const rest = { ...last }
      if (key === 'status') delete rest.price
      if (last[key]) rest[key] = key === 'sku' ? undefined : check(next)[key]
      return rest
    })
  }
  const blur = (key: keyof ProductInput) => setErrors((last) => ({ ...last, [key]: check(model)[key] }))

  async function blurSku() {
    const sku = model.sku
    const request = ++checks.current
    const local = check(model).sku
    setErrors((last) => ({ ...last, sku: local }))
    if (local) return
    const problem = await skuProblem(sku, productId)
    // A newer check, or a submit, speaks now.
    if (request === checks.current) setErrors((last) => ({ ...last, sku: problem }))
  }

  function setBusy(value: boolean) {
    sending.current = value
    setSaving(value)
    if (busy) busy.current = value
  }

  function refuse(found: Errors) {
    setErrors(found)
    setRefusals((n) => n + 1)
    setBusy(false)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current) return
    setBusy(true)
    setSaveError('')
    checks.current++
    const sent = { ...model }
    const found = check(sent)
    if (!found.sku) {
      const problem = await skuProblem(sent.sku, productId)
      if (problem) found.sku = problem
    }
    if (Object.keys(found).length) return refuse(found)
    setErrors({})
    try {
      const product = productId === null ? await api.create(sent) : await api.update(productId, sent)
      setBusy(false)
      onSaved(product)
    } catch (error) {
      if (error instanceof FieldError) return refuse(error.fields)
      setSaveError(MESSAGES.saveFailed)
      setBusy(false)
    }
  }

  const id = (key: keyof ProductInput) => `${name}_${key}`
  return (
    <form ref={form} noValidate onSubmit={submit}>
      {saveError && (
        <IAlert variant="danger" className="mb-4">
          {saveError}
        </IAlert>
      )}
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <IFormItem label="Name" htmlFor={id('name')} required error={errors.name}>
          <IInput id={id('name')} value={model.name} onChange={(e) => set('name', e.target.value)} onBlur={() => blur('name')} />
        </IFormItem>
        <IFormItem label="SKU" htmlFor={id('sku')} required error={errors.sku}>
          <IInput id={id('sku')} placeholder="AUD-1001" value={model.sku} onChange={(e) => set('sku', e.target.value)} onBlur={() => void blurSku()} />
        </IFormItem>
        <IFormItem label="Category" htmlFor={id('category')} required error={errors.category}>
          <ISelect<Category> id={id('category')} options={CATEGORY_OPTIONS} placeholder="Choose a category" value={model.category ?? null} onChange={(value) => set('category', value)} />
        </IFormItem>
        <IFormItem label="Status">
          <ISegmented options={STATUS_OPTIONS} value={model.status} onChange={(value) => set('status', value as Status)} />
        </IFormItem>
        <IFormItem label="Price (USD)" htmlFor={id('price')} required error={errors.price}>
          <IInputNumber id={id('price')} className="w-full" min={0} precision={2} value={model.price} onChange={(value) => set('price', value)} />
        </IFormItem>
        <IFormItem label="Stock" htmlFor={id('stock')} required error={errors.stock}>
          <IInputNumber id={id('stock')} className="w-full" min={0} precision={0} value={model.stock} onChange={(value) => set('stock', value)} />
        </IFormItem>
      </div>
      <IFormItem label="Description" htmlFor={id('description')}>
        <ITextarea id={id('description')} rows={3} maxLength={200} showCount value={model.description} onChange={(e) => set('description', e.target.value)} />
      </IFormItem>
      <div className="flex flex-wrap justify-end gap-2">
        <IButton onClick={onCancel}>Cancel</IButton>
        <IButton type="submit" variant="primary" loading={saving}>
          Save
        </IButton>
      </div>
    </form>
  )
}
