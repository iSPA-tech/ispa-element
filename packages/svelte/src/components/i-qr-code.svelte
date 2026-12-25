<!--
  What it does: A QR code for a link or a short text, with an optional centre icon and a download button. The children are what shows without
  the script; left out, the label or the value. Docs: https://element.ispa.tech/components/qr-code
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/qr-code.css'
  import { bemClasses, qrCodeRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
    value: string
    /** Pixels. */
    size?: number
    /** Error correction level: `L`, `M`, `Q` or `H`. */
    ecc?: string
    /** Address of a picture for the middle. */
    icon?: string
    /** What a screen reader says. */
    label?: string
    download?: boolean
    /** `ink` or `primary`. */
    color?: string
  }
  let { value, size, ecc, icon, label, download, color, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const named = $derived(label ?? (text('ispa.qr-code.label', '') || undefined))
  const { root } = bemClasses(qrCodeRecipe, { color: false })
  behave()
</script>

<ispa-qr-code {...rest} class={[root, className]} {value} {size} {ecc} {icon} label={named} {color} download={download ? '' : undefined}>{#if children}{@render children()}{:else}{named ?? value}{/if}</ispa-qr-code>
