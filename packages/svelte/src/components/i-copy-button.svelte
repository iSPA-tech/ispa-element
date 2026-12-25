<!--
  What it does: A button that copies a value or the text of another element to the clipboard, then says so for a moment.
  Docs: https://element.ispa.tech/components/copy-button
-->
<script lang="ts">
  // The tag draws the button with `copyButtonRecipe`.
  import '../base.ts'
  import '@ispa-tech/element-css/copy-button.css'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'oncopy' | 'onerror' | 'children'> {
    /** The text to copy. */
    value?: string
    /** CSS selector of an element whose text is copied when there is no `value`. */
    target?: string
    /** `default`, `primary`, `ghost`, `text` or `link`. */
    variant?: string
    /** `xs`, `sm`, `base`, `md` or `lg`. */
    size?: string
    /** Visible label and accessible name. */
    label?: string
    copiedLabel?: string
    failedLabel?: string
    /** The label is read out but not shown. */
    iconOnly?: boolean
    /** Milliseconds the copied state stays. */
    timeout?: number
    disabled?: boolean
    oncopy?: (text: string) => void
    onerror?: () => void
  }
  let { value, target, variant, size, label, copiedLabel, failedLabel, iconOnly, timeout, disabled, oncopy, onerror, ...rest }: Props = $props()
  const text = getTexts()
  const own = (key: string) => text(`ispa.copy-button.${key}`, '') || undefined
  behave()
  const heard = { 'onispa:copy': (event: CustomEvent<string>) => oncopy?.(event.detail), 'onispa:copy-failed': () => onerror?.() }
</script>

<ispa-copy-button
  {value}
  {target}
  {variant}
  {size}
  label={label ?? own('copy')}
  copied-label={copiedLabel ?? own('copied')}
  failed-label={failedLabel ?? own('failed')}
  icon-only={iconOnly ? '' : undefined}
  {timeout}
  disabled={disabled ? '' : undefined}
  {...rest}
  {...heard}
></ispa-copy-button>
