<!--
  What it does: A button that opens a small menu of links to add one event to Google Calendar, Outlook.com or any calendar app through an .ics file, with no request to a third party until the visitor chooses.
  How to use it: props title, start, end, location, description, url, repeat, until, label, filename, variant, size; slots none; events none.
  Footprint: fluid, height the height of the chosen button size; the menu floats below it and adds nothing to the page height.
  Needs: button, dropdown.
  Docs: https://element.ispa.tech/components/add-to-calendar
-->
<script setup lang="ts">
import { calendarEvent, googleCalendarUrl, icsDataUrl, outlookCalendarUrl, rovingKeys, type CalendarRepeat } from '@ispa-tech/element-core'
import { computed, ref, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import IButton from './i-button.vue'
import IDropdown from './i-dropdown.vue'

defineOptions({ name: 'IAddToCalendar' })

const props = defineProps({
  /** The name of the event. Required: without it nothing is rendered. */
  title: { type: String, default: '' },
  /** An ISO string: with an offset or `Z` a fixed moment, with no offset floating local time, a date alone all-day. */
  start: { type: String, default: '' },
  /** Same forms. Default: an hour after the start; for an all-day event the last day. */
  end: { type: String, default: '' },
  location: { type: String, default: '' },
  description: { type: String, default: '' },
  /** Added to the end of the description. */
  url: { type: String, default: '' },
  repeat: { type: String as PropType<CalendarRepeat>, default: 'none' },
  /** The last day of the repetition, inclusive. */
  until: { type: String, default: '' },
  /** The name of the button. Falls back to the string `ispa.add-to-calendar.label`. */
  label: { type: String, default: '' },
  /** The name of the downloaded file. */
  filename: { type: String, default: 'event.ics' },
  /** Passed to the button. */
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'md' },
})

const config = useIspaConfig()
const open = ref(false)
const event = computed(() => calendarEvent({ title: props.title, start: props.start, end: props.end, location: props.location, description: props.description, url: props.url, repeat: props.repeat, until: props.until }))
const name = computed(() => props.label || config.t('ispa.add-to-calendar.label', 'Add to calendar'))
const links = computed(() => {
  const e = event.value
  if (!e) return []
  const list = [{ id: 'google', text: config.t('ispa.add-to-calendar.google', 'Google Calendar'), href: googleCalendarUrl(e), external: true }]
  const outlook = outlookCalendarUrl(e)
  // Outlook.com has no link that repeats: the item is left out then.
  if (outlook) list.push({ id: 'outlook', text: config.t('ispa.add-to-calendar.outlook', 'Outlook.com'), href: outlook, external: true })
  list.push({ id: 'ics', text: config.t('ispa.add-to-calendar.ics', 'Apple Calendar or other app (.ics)'), href: icsDataUrl(e), external: false })
  return list
})

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const items = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitem"]')]
  const next = rovingKeys(event, items.indexOf(event.target as HTMLElement), items.length)
  if (next === null) return
  event.preventDefault()
  items[next]?.focus()
}
// The link has been followed by the time the menu closes (the file link must still be in the page when it is activated).
const afterLink = () => void setTimeout(() => (open.value = false))
</script>

<template>
  <span v-if="event" class="i-add-to-calendar inline-flex">
    <IDropdown v-model="open" :trigger="['click']">
      <IButton :variant="variant" :size="size">
        <template #icon>
          <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z" /></svg>
        </template>
        {{ name }}
      </IButton>
      <template #overlay>
        <div role="menu" aria-orientation="vertical" :aria-label="name" class="grid w-max min-w-48 max-w-[calc(100vw-2rem)] rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border outline-none" @keydown="onKeydown">
          <a
            v-for="link in links"
            :key="link.id"
            role="menuitem"
            tabindex="-1"
            class="flex min-h-11 w-full items-center rounded-md px-3 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus focus:bg-surface-hover"
            :href="link.href"
            :target="link.external ? '_blank' : undefined"
            :rel="link.external ? 'noopener' : undefined"
            :download="link.external ? undefined : filename"
            :data-target="link.id"
            @click="afterLink"
          >{{ link.text }}</a>
        </div>
      </template>
    </IDropdown>
  </span>
</template>
