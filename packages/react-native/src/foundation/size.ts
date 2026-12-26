/** The five sizes of a control. The names are those of the web, the heights are for a finger. A height is a minimum: large text makes a control taller. */
export type IspaSize = 'xs' | 'sm' | 'base' | 'md' | 'lg'
export type IspaStatus = 'error' | 'warning' | 'success'

export const SIZES: Record<IspaSize, { height: number; fontSize: number; padding: number; gap: number; icon: number }> = {
  xs: { height: 28, fontSize: 12, padding: 8, gap: 4, icon: 14 },
  sm: { height: 36, fontSize: 14, padding: 12, gap: 6, icon: 16 },
  base: { height: 48, fontSize: 16, padding: 16, gap: 8, icon: 18 },
  md: { height: 52, fontSize: 16, padding: 18, gap: 8, icon: 20 },
  lg: { height: 56, fontSize: 18, padding: 20, gap: 10, icon: 22 },
}

/** The widest a sheet or a dialog gets on a tablet. */
export const MAX_SHEET_WIDTH = 560
