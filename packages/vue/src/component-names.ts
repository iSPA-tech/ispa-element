/**
 * Names of the exported components, as plain data. The resolver entry reads this list, so a Vite config (which runs
 * in Node and cannot load a .vue file) never reaches a component. A test keeps it equal to components/index.ts.
 */
export const COMPONENT_NAMES = [
  'IAlert',
  'IAttentionStrip',
  'IBadge',
  'IBox',
  'IButton',
  'IChart',
  'IConfirm',
  'ICount',
  'IEmpty',
  'IIcon',
  'INotification',
  'IPopconfirm',
  'IPricingToggle',
  'ISegmented',
  'ISkeleton',
  'IStatStrip',
  'IStatTile',
  'ISwitch',
  'IToast',
  'ITooltip',
] as const
