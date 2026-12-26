import type { GalleryEntry } from './gallery'
import { entries as buttons } from './pages/buttons'
import { entries as choices } from './pages/choices'
import { entries as data, longTable, longTree } from './pages/data'
import { entries as dates } from './pages/dates'
import { entries as display } from './pages/display'
import { entries as fields } from './pages/fields'
import { entries as figures } from './pages/figures'
import { entries as overlays } from './pages/overlays'

/** The pages of the gallery. */
export const pages: Record<string, GalleryEntry[]> = {
  Buttons: buttons,
  Display: display,
  Figures: figures,
  Choices: choices,
  Fields: fields,
  'Dates and times': dates,
  'Dialogs and messages': overlays,
  'Table and tree': data,
  'Long table': [longTable],
  'Long tree': [longTree],
}
