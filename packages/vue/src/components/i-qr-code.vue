<!--
  What it does: A QR code for a link or a short text, drawn as one SVG path that stays sharp at any size, with an optional centre icon and a download button.
  How to use it: props value, size, ecc, icon, label, download, color; slots none; events none.
  Footprint: fixed, min-width size px (default 160px), height size px (default 160px), plus the download button when it is on.
  Needs: none.
  Docs: https://element.ispa.tech/components/qr-code
-->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { qrCodeRecipe, qrMatrix, qrPath, qrSvgFile, recipeClasses, saveTextFile } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IQrCode' })

const props = defineProps({
  /** The text or link to encode. Required. */
  value: { type: String, required: true },
  /** Side of the code in pixels. */
  size: { type: Number, default: 160 },
  /** Error correction level: `L`, `M`, `Q` or `H`. Forced to `H` when `icon` is set. */
  ecc: { type: String, default: 'M' },
  /** An image URL drawn in the centre, at most 20% of the width. */
  icon: { type: String, default: '' },
  /** Accessible name of the image. Falls back to the string `ispa.qr-code.label`. */
  label: { type: String, default: '' },
  /** Show a button that saves the code as `qr-code.svg`. */
  download: { type: Boolean, default: false },
  /** Colour of the dark squares: `ink` or `primary`. */
  color: { type: String, default: 'ink' },
})

const config = useIspaConfig()
const classes = computed(() => recipeClasses(qrCodeRecipe, { color: props.color }))
const text = (key: string, fallback: string) => config.t(`ispa.qr-code.${key}`, fallback)
const name = computed(() => props.label || text('label', 'QR code'))
const level = computed(() => (props.icon ? 'H' : (['L', 'M', 'Q', 'H'].includes(props.ecc) ? props.ecc : 'M')) as 'L' | 'M' | 'Q' | 'H')
const matrix = computed(() => qrMatrix(props.value, level.value))
const code = computed(() => (matrix.value ? qrPath(matrix.value) : null))
const side = computed(() => `${props.size}px`)
const svg = ref<SVGSVGElement | null>(null)

function save() {
  if (!code.value) return
  saveTextFile(qrSvgFile(code.value, svg.value ? getComputedStyle(svg.value).color : '#000'), 'qr-code.svg')
}
</script>

<template>
  <div class="i-qr-code" :class="classes.root" :data-state="code ? 'ready' : 'error'">
    <div :class="classes.parts.frame" :style="{ width: side, height: side }" data-part="frame">
      <svg v-if="code" ref="svg" role="img" :aria-label="name" :viewBox="`0 0 ${code.size} ${code.size}`" shape-rendering="crispEdges" :class="classes.parts.code">
        <path :d="code.d" fill="currentColor" />
      </svg>
      <img v-if="code && icon" :src="icon" alt="" :class="classes.parts.icon" data-part="icon" />
      <div v-if="!code" :class="classes.parts.error" data-part="error">{{ text('error', 'This text is too long for a QR code') }}</div>
    </div>
    <button v-if="download && code" type="button" :class="classes.parts.download" data-part="download" @click="save">{{ text('download', 'Download') }}</button>
  </div>
</template>
