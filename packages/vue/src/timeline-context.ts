import type { InjectionKey, Ref } from 'vue'

/** Whether the timeline around an item has `progress` on. Items outside a timeline read false. */
export const TIMELINE_PROGRESS: InjectionKey<Ref<boolean>> = Symbol('ISPA_TIMELINE_PROGRESS')
