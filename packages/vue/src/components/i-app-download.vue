<!--
  What it does: Links to the App Store and Google Play for a mobile app, as plain text buttons that the site may swap for its own store badges, with an optional QR code on wide screens.
  How to use it: props ios, android, appName, qr, size; slots ios, android; events none.
  Footprint: fluid, min-width the longest store text on one line at 320px, or the links stack, height one row of 44px, 48px or 56px links; the QR block (120px plus caption) shows from md and sits beside the links.
  Needs: qr-code.
  Docs: https://element.ispa.tech/components/app-download
-->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { detectPlatform } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import IQrCode from './i-qr-code.vue'

defineOptions({ name: 'IAppDownload' })

const props = defineProps({
  /** The App Store address. Empty draws no link. */
  ios: { type: String, default: '' },
  /** The Google Play address. Empty draws no link. */
  android: { type: String, default: '' },
  /** The name of the app, used in the accessible names. */
  appName: { type: String, default: '' },
  /** The address to encode in the QR block. Empty draws none. */
  qr: { type: String, default: '' },
  /** `sm`, `base` or `lg`. */
  size: { type: String, default: 'base' },
})

const config = useIspaConfig()
const text = (key: string, fallback: string) => config.t(`ispa.app-download.${key}`, fallback)
// Empty until the script has read the platform, so the server markup and the first paint are the neutral look.
const platform = ref('')
onMounted(() => {
  platform.value = detectPlatform()
})

const groupName = computed(() => (props.appName ? text('label', 'Download {app}').replace('{app}', props.appName) : text('label-default', 'Download the app')))
const iosText = computed(() => text('app-store', 'Download on the App Store'))
const androidText = computed(() => text('google-play', 'Get it on Google Play'))
// A badge in the slot names the link by its own text or alt, so no label is written over it.
const name = (label: string, hasSlot: boolean) => (props.appName && !hasSlot ? `${label}, ${props.appName}` : undefined)

const SIZES: Record<string, string> = { sm: 'min-h-11 px-3 text-sm', base: 'min-h-12 px-4 text-base', lg: 'min-h-14 px-6 text-base' }
// Both links share one look until the platform is known; then only the colours of the visitor's own store change.
const LOOK =
  'inline-flex items-center justify-center rounded-md bg-surface text-center font-medium text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none'
const IOS_PRIMARY = 'group-data-[platform=ios]/app:bg-primary group-data-[platform=ios]/app:text-on-primary group-data-[platform=ios]/app:inset-ring-transparent group-data-[platform=ios]/app:hover:bg-primary-hover'
const ANDROID_PRIMARY = 'group-data-[platform=android]/app:bg-primary group-data-[platform=android]/app:text-on-primary group-data-[platform=android]/app:inset-ring-transparent group-data-[platform=android]/app:hover:bg-primary-hover'
const BADGE = 'inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
</script>

<template>
  <div class="i-app-download group/app flex flex-wrap items-center gap-x-6 gap-y-4" :data-platform="platform || undefined" :data-size="size">
    <div class="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap" role="group" :aria-label="groupName" data-part="group">
      <a v-if="ios" :href="ios" :class="$slots.ios ? BADGE : [LOOK, SIZES[size] ?? SIZES.base, IOS_PRIMARY]" :aria-label="name(iosText, !!$slots.ios)" data-store="ios">
        <slot name="ios">{{ iosText }}</slot>
      </a>
      <a v-if="android" :href="android" :class="$slots.android ? BADGE : [LOOK, SIZES[size] ?? SIZES.base, ANDROID_PRIMARY]" :aria-label="name(androidText, !!$slots.android)" data-store="android">
        <slot name="android">{{ androidText }}</slot>
      </a>
    </div>
    <!-- Shown from md up by CSS alone, so a phone never draws a code to scan from itself. -->
    <div v-if="qr" class="hidden flex-col items-center gap-2 md:flex" data-part="qr">
      <IQrCode :value="qr" :size="120" />
      <p class="max-w-40 text-center text-sm text-ink-muted" data-part="caption">{{ text('scan', 'Scan with your phone to download') }}</p>
    </div>
  </div>
</template>
