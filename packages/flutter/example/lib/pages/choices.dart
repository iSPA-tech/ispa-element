import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

const _delivery = [
  IRadioOption(value: 'standard', label: 'Standard delivery', description: 'Three to five working days', extra: '\$4'),
  IRadioOption(value: 'express', label: 'Express delivery', description: 'The next working day', extra: '\$12'),
  IRadioOption(value: 'drone', label: 'Same day', description: 'Not offered in your area', disabled: true),
];

const _ranges = [
  IRadioOption(value: 'day', label: 'Day'),
  IRadioOption(value: 'week', label: 'Week'),
  IRadioOption(value: 'month', label: 'Month'),
];

const _categories = [
  IChipOption(value: 'all', label: 'All', count: 48),
  IChipOption(value: 'coffee', label: 'Coffee', count: 12),
  IChipOption(value: 'tea', label: 'Tea', count: 9),
  IChipOption(value: 'bakery', label: 'Bakery', count: 27),
  IChipOption(value: 'seasonal', label: 'Seasonal', disabled: true),
];

final choicesEntries = <GalleryEntry>[
  GalleryEntry('Pagination', (context) => Holds(3, (context, page, set) => IPagination(current: page, total: 48, onChanged: set))),
  GalleryEntry(
    'Pagination with a total and a page size',
    (context) => Holds(
      (page: 6, size: 20),
      (context, value, set) => IPagination(
        current: value.page,
        pageSize: value.size,
        total: 385,
        showTotal: (total, range) => '${range.first}-${range.last} of $total orders',
        onChanged: (page) => set((page: page, size: value.size)),
        onPageSizeChanged: (size) => set((page: 1, size: size)),
      ),
    ),
  ),
  GalleryEntry(
    'Simple pagination',
    (context) => Holds(2, (context, page, set) => IPagination(current: page, total: 90, simple: true, onChanged: set)),
  ),
  GalleryEntry(
    'Checkbox',
    (context) => Holds(
      true,
      (context, value, set) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ICheckbox(value: value, onChanged: set, child: const Text('Send me the receipt by email')),
          ICheckbox(value: false, indeterminate: true, onChanged: (_) {}, child: const Text('Some products selected')),
          ICheckbox(value: true, onChanged: null, child: const Text('Accept the store terms')),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Checkbox group with a limit',
    (context) => Holds(
      const ['mon', 'wed'],
      (context, value, set) => ICheckboxGroup<String>(
        label: 'Days off',
        look: ICheckboxGroupLook.chip,
        max: 2,
        value: value,
        onChanged: set,
        options: const [
          ICheckboxOption(value: 'mon', label: 'Monday'),
          ICheckboxOption(value: 'tue', label: 'Tuesday'),
          ICheckboxOption(value: 'wed', label: 'Wednesday'),
          ICheckboxOption(value: 'thu', label: 'Thursday'),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Radio group',
    (context) => Holds(
      'week',
      (context, value, set) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          IRadioGroup<String>(label: 'Report', options: _ranges, value: value, onChanged: set),
          IRadioGroup<String>(label: 'Report', optionType: IRadioOptionType.button, options: _ranges, value: value, onChanged: set),
          IRadioGroup<String>(
            label: 'Report',
            optionType: IRadioOptionType.button,
            buttonStyle: IRadioButtonStyle.solid,
            options: _ranges,
            value: value,
            onChanged: set,
          ),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Radio cards',
    (context) => Holds(
      'standard',
      (context, value, set) =>
          IRadioGroup<String>(label: 'Delivery', optionType: IRadioOptionType.card, options: _delivery, value: value, onChanged: set),
    ),
  ),
  GalleryEntry(
    'Switch',
    (context) => Holds(
      true,
      (context, value, set) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          ISwitch(
            value: value,
            onChanged: set,
            title: 'Stock alerts',
            desc: 'A message when a product runs low',
            float: ISwitchFloat.right,
          ),
          ISwitch(
            value: value,
            onChanged: set,
            label: 'Online orders',
            textOn: 'Open',
            textOff: 'Closed',
            colorOn: ISwitchColor.primary,
            showIcon: true,
          ),
          ISwitch(value: false, onChanged: (_) {}, label: 'Saving', textOn: 'Saving', loading: true),
          const ISwitch(value: true, onChanged: null, label: 'Card payments', textOn: 'Set by head office', size: IspaSize.sm),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Slider',
    (context) => Holds(
      35.0,
      (context, value, set) => Column(
        children: [
          ISlider(label: 'Discount', value: value, step: 5, onChanged: set),
          const ISlider(label: 'Fixed discount', value: 60, onChanged: null),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Rate',
    (context) => Holds(
      3.5,
      (context, value, set) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          IRate(label: 'Your rating', value: value, allowHalf: true, onChanged: set),
          const IRate(value: 4.5, size: IspaSize.sm),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Segmented',
    (context) => Holds(
      'week',
      (context, value, set) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          for (final size in [IspaSize.base, IspaSize.sm])
            ISegmented<String>(
              label: 'Sales by',
              size: size,
              value: value,
              onChanged: set,
              options: const [
                ISegmentedOption(value: 'day', label: 'Day'),
                ISegmentedOption(value: 'week', label: 'Week'),
                ISegmentedOption(value: 'month', label: 'Month'),
                ISegmentedOption(value: 'year', label: 'Year', disabled: true),
              ],
            ),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Segmented over the full width, and one that scrolls',
    (context) => Column(
      spacing: 12,
      children: [
        Holds(
          'list',
          (context, value, set) => ISegmented<String>(
            label: 'Show orders as',
            block: true,
            value: value,
            onChanged: set,
            options: const [
              ISegmentedOption(value: 'list', label: 'List', icon: IIcon(IspaIcons.list)),
              ISegmentedOption(value: 'calendar', label: 'Calendar', icon: IIcon(IspaIcons.calendar)),
            ],
          ),
        ),
        Holds(
          4,
          (context, value, set) => ISegmented<int>(
            label: 'Week',
            value: value,
            onChanged: set,
            options: [for (var week = 1; week <= 8; week++) ISegmentedOption(value: week, label: 'Week $week')],
          ),
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Chip group, one choice',
    (context) =>
        Holds('coffee', (context, value, set) => IChipGroup<String>(label: 'Category', options: _categories, value: value, onChanged: set)),
  ),
  GalleryEntry(
    'Chip group, several choices in one row',
    (context) => Holds(
      const ['tea', 'bakery'],
      (context, value, set) => IChipGroup<String>.multiple(
        label: 'Show in the menu',
        size: IspaSize.sm,
        wrap: false,
        options: _categories,
        values: value,
        onChanged: set,
      ),
    ),
  ),
  GalleryEntry(
    'Toggle button',
    (context) => Holds(
      true,
      (context, liked, set) => Wrap(
        spacing: 8,
        runSpacing: 4,
        children: [
          IToggleButton(label: 'Like', pressed: liked, count: liked ? 128 : 127, onChanged: set),
          IToggleButton(label: 'Save', icon: IToggleButtonIcon.bookmark, pressed: !liked, onChanged: (on) => set(!on)),
          IToggleButton(label: 'Favourite', icon: IToggleButtonIcon.star, pressed: liked, onChanged: set),
          const IToggleButton(label: 'Archived', pressed: false, onChanged: null),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Tabs',
    (context) => ITabs<String>(
      label: 'Product',
      items: [
        ITabItem(value: 'details', label: 'Details', builder: (_) => const Text('Arabica beans, roasted in small batches every week.')),
        ITabItem(value: 'stock', label: 'Stock', builder: (_) => const Text('42 bags in the shop, 120 in the warehouse.')),
        ITabItem(value: 'reviews', label: 'Customer reviews', builder: (_) => const Text('4.7 out of 5 from 86 reviews.')),
        const ITabItem(value: 'history', label: 'History', disabled: true),
      ],
    ),
  ),
  GalleryEntry(
    'Card tabs that play by themselves',
    (context) => ITabs<int>(
      type: ITabsType.card,
      autoplay: true,
      items: [
        ITabItem(value: 1, label: 'Order', builder: (_) => const Text('Choose your products and pay online.')),
        ITabItem(value: 2, label: 'Pack', builder: (_) => const Text('We pack the order the same day.')),
        ITabItem(value: 3, label: 'Deliver', builder: (_) => const Text('A courier brings it to your door.')),
      ],
    ),
  ),
  GalleryEntry(
    'Collapse',
    (context) => const ICollapse<String>(
      accordion: true,
      initialValue: ['shipping'],
      panels: [
        ICollapsePanel(value: 'shipping', header: 'Shipping', child: Text('Orders placed before 2 pm leave the same day.')),
        ICollapsePanel(value: 'returns', header: 'Returns', extra: Text('30 days'), child: Text('Bring the receipt to any shop.')),
        ICollapsePanel(value: 'payment', header: 'Payment', child: Text('Card, bank transfer or cash on delivery.')),
      ],
    ),
  ),
];
