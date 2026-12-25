import { CLOSE_ICON, STATUS_ICONS } from '@ispa-tech/element-core/icons'

/** The drawing of an icon: SVG path data for a 20 by 20 box, filled with the even-odd rule, or drawn as a line when `stroke` is set. */
export interface IspaIconData {
  path: string
  /** The width of the line, in units of the box. */
  stroke?: number
}

/** The icons that the components use. */
export const icons = {
  check: { path: 'M4.5 10.5l3.5 3.5 7.5-8', stroke: 2 },
  minus: { path: 'M5 10h10', stroke: 2 },
  plus: { path: 'M10 4.5v11M4.5 10h11', stroke: 1.75 },
  chevronDown: { path: 'M5.5 7.75L10 12.25l4.5-4.5', stroke: 1.75 },
  chevronUp: { path: 'M5.5 12.25L10 7.75l4.5 4.5', stroke: 1.75 },
  chevronLeft: { path: 'M12.25 5.5L7.75 10l4.5 4.5', stroke: 1.75 },
  chevronRight: { path: 'M7.75 5.5l4.5 4.5-4.5 4.5', stroke: 1.75 },
  chevronsLeft: { path: 'M10 5.5L5.5 10l4.5 4.5M15 5.5L10.5 10l4.5 4.5', stroke: 1.75 },
  chevronsRight: { path: 'M5 5.5L9.5 10 5 14.5M10 5.5l4.5 4.5-4.5 4.5', stroke: 1.75 },
  arrowUp: { path: 'M10 15.5v-11M5.5 9L10 4.5 14.5 9', stroke: 1.75 },
  arrowDown: { path: 'M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5', stroke: 1.75 },
  search: { path: 'M14.25 9a5.25 5.25 0 1 1-10.5 0 5.25 5.25 0 0 1 10.5 0zM13 13l4 4', stroke: 1.75 },
  eye: { path: 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM12.25 10a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0z', stroke: 1.5 },
  eyeOff: { path: 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM12.25 10a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0zM3.5 3.5l13 13', stroke: 1.5 },
  calendar: { path: 'M4.5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5V6a1.5 1.5 0 0 1 1.5-1.5zM3 8.5h14M6.75 3v3M13.25 3v3', stroke: 1.5 },
  clock: { path: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM10 6v4.25l2.75 1.75', stroke: 1.5 },
  copy: { path: 'M8 7h7.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 16V8.5A1.5 1.5 0 0 1 8 7zM4 13V4.5A1.5 1.5 0 0 1 5.5 3H13', stroke: 1.5 },
  pencil: { path: 'M13.5 3.5l3 3L7 16l-3.75.75L4 13z', stroke: 1.5 },
  star: { path: 'M10 2.25l2.39 4.85 5.36.78-3.88 3.78.92 5.33L10 14.47l-4.79 2.52.92-5.33L2.25 7.88l5.36-.78z' },
  list: { path: 'M7.5 5h9M7.5 10h9M7.5 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01', stroke: 1.75 },
  sort: { path: 'M6.5 8L10 4.5 13.5 8M6.5 12l3.5 3.5 3.5-3.5', stroke: 1.75 },
  image: { path: 'M4.5 3.5h11A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM3.5 14l4-4 3.5 3.5 2-2 3.5 3.5M13.75 7.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', stroke: 1.5 },
  close: { path: CLOSE_ICON },
  info: { path: STATUS_ICONS.info! },
} satisfies Record<string, IspaIconData>

/** The icon of a tone: `info`, `success`, `warning`, `danger`, or the default one for any other name. */
export const statusIcon = (tone: string): IspaIconData => ({ path: STATUS_ICONS[tone] ?? STATUS_ICONS.default! })
