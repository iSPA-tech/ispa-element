import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

const _cities = <ISelectEntry<String>>[
  ISelectGroup('North', [ISelectOption('hn', 'Hanoi'), ISelectOption('hp', 'Hai Phong', disabled: true)]),
  ISelectGroup('Central', [ISelectOption('dn', 'Da Nang', description: 'Warehouse 2')]),
  ISelectGroup('South', [ISelectOption('hcm', 'Ho Chi Minh City'), ISelectOption('ct', 'Can Tho')]),
];

final fieldsEntries = <GalleryEntry>[
  GalleryEntry(
    'Input',
    (context) => const Column(
      children: [
        IFormItem(
          label: 'Product name',
          required: true,
          child: IInput(initialValue: 'Linen shirt', allowClear: true, showCount: true, maxLength: 40),
        ),
        SizedBox(height: 12),
        IFormItem(
          label: 'Password',
          child: IInput(initialValue: 'secret', password: true, showCount: true),
        ),
        SizedBox(height: 12),
        IInput(label: 'Search orders', placeholder: 'Search orders', search: true),
        SizedBox(height: 12),
        IFormItem(
          label: 'Website',
          error: 'Enter a full address',
          child: IInput(initialValue: 'example', addonBefore: Text('https://')),
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Textarea',
    (context) => const Column(
      children: [
        IFormItem(
          label: 'Delivery note',
          child: ITextarea(placeholder: 'Anything the courier should know', showCount: true, maxLength: 200),
        ),
        SizedBox(height: 16),
        ITextarea(
          label: 'Description',
          autoSize: true,
          initialValue: 'A light linen shirt.\nWashed before sewing, so it keeps its size.\nMade in Hoi An.',
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Textarea, disabled',
    (context) => const ITextarea(label: 'Internal note', initialValue: 'Closed with the order.', enabled: false),
  ),
  GalleryEntry(
    'Input number',
    (context) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Holds<num?>(2, (context, value, set) => IInputNumber(label: 'Quantity', value: value, onChanged: set, min: 0, max: 20)),
        const SizedBox(height: 12),
        Holds<num?>(
          12.5,
          (context, value, set) => IInputNumber(
            label: 'Weight',
            value: value,
            onChanged: set,
            step: 0.5,
            precision: 1,
            addonAfter: const Text('kg'),
            width: 240,
          ),
        ),
        const SizedBox(height: 12),
        const IInputNumber(label: 'Stock', value: 48, onChanged: null),
      ],
    ),
  ),
  GalleryEntry(
    'Input number with an error',
    (context) => IFormItem(
      label: 'Discount in percent',
      error: 'At most 50 percent',
      child: Holds<num?>(60, (context, value, set) => IInputNumber(value: value, onChanged: set, min: 0, width: double.infinity)),
    ),
  ),
  GalleryEntry(
    'Select',
    (context) => Column(
      children: [
        IFormItem(
          label: 'Ship from',
          child: Holds<String?>(
            'dn',
            (context, value, set) => ISelect<String>(value: value, onChanged: set, options: _cities, showSearch: true, allowClear: true),
          ),
        ),
        const SizedBox(height: 12),
        Holds<String?>(
          null,
          (context, value, set) =>
              ISelect<String>(label: 'City', placeholder: 'Choose a city', value: value, onChanged: set, options: _cities),
        ),
        const SizedBox(height: 12),
        const ISelect<String>(label: 'Country', value: 'vn', onChanged: null, options: [ISelectOption('vn', 'Vietnam')]),
      ],
    ),
  ),
  GalleryEntry(
    'Select, several values',
    (context) => Holds<List<String>>(
      const ['hn', 'dn', 'hcm'],
      (context, values, set) =>
          ISelect<String>.multiple(label: 'Delivery areas', values: values, onChanged: set, options: _cities, showSearch: true),
    ),
  ),
  GalleryEntry(
    'Editable text',
    (context) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Holds<String>(
          'Summer collection',
          (context, value, set) => IEditableText(
            value: value,
            onChanged: set,
            label: 'Collection name',
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
          ),
        ),
        Holds<String>(
          '',
          (context, value, set) => IEditableText(
            value: value,
            onChanged: set,
            label: 'Short description',
            placeholder: 'Add a short description',
            required: false,
            onSave: (text) => Future<String?>.delayed(const Duration(milliseconds: 1200)),
          ),
        ),
      ],
    ),
  ),
];
