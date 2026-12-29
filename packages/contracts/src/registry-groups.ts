// The one hand-written input of the registry: the group of each component. It is the menu of the documentation site
// (element.ispa.tech). The registry lists the components in this order; a component that is not here is not in the registry.
export const COMPONENT_GROUPS: Record<string, string[]> = {
  'Data entry': [
    'auto-complete', 'cascader', 'checkbox', 'checkbox-group', 'chip-group', 'color-input', 'date-picker', 'editable-text', 'form', 'form-item', 'input',
    'input-number', 'otp-input', 'password-strength', 'pricing-toggle', 'radio', 'radio-button', 'radio-group', 'range-picker', 'rate', 'segmented',
    'select', 'select-opt-group', 'select-option', 'slider', 'sortable-list', 'switch', 'textarea', 'theme-switch', 'time-picker',
    'time-range-picker', 'upload',
  ],
  Navigation: [
    'announcement-pill', 'back-to-top', 'breadcrumb', 'command-palette', 'dropdown', 'language-switch', 'menu', 'menu-divider', 'menu-item', 'pagination', 'steps',
    'tab-panel', 'tabs', 'toc',
  ],
  Layout: ['action-bar', 'backdrop', 'box', 'card', 'collapse', 'collapse-panel', 'divider', 'sticky-header'],
  'Data display': [
    'avatar', 'avatar-group', 'badge', 'badge-count', 'calendar', 'chart', 'code-block', 'compare-slider', 'count', 'countdown', 'descriptions', 'descriptions-item',
    'embed', 'empty', 'image', 'lightbox', 'list', 'list-item', 'list-item-meta', 'popover', 'qr-code', 'read-more', 'stat-strip', 'stat-tile', 'statistic', 'table',
    'tag', 'ticker', 'timeline', 'timeline-item', 'tooltip', 'tree',
  ],
  Feedback: [
    'alert', 'attention-strip', 'confirm', 'drawer', 'modal', 'network-status', 'notification', 'popconfirm', 'progress', 'reading-progress', 'result', 'save-status',
    'skeleton', 'spin', 'toast', 'usage-meter',
  ],
  General: ['add-to-calendar', 'app-download', 'button', 'copy-button', 'float-button', 'icon', 'share-button', 'text-effect', 'toggle-button'],
  Marketing: ['banner', 'carousel', 'carousel-item', 'logo-marquee', 'plan-compare', 'rating-summary', 'testimonial'],
}

/** The order of the groups in a menu. Above, the order of the components is that of the first registry and stays. */
export const GROUP_ORDER = ['General', 'Layout', 'Navigation', 'Data entry', 'Data display', 'Feedback', 'Marketing']
