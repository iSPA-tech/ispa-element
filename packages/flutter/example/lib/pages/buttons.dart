import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

final buttonEntries = <GalleryEntry>[
  GalleryEntry(
    'Variants',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [for (final variant in IButtonVariant.values) IButton(variant: variant, onPressed: () {}, child: Text(variant.name))],
    ),
  ),
  GalleryEntry(
    'Sizes',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [for (final size in IspaSize.values) IButton(size: size, onPressed: () {}, child: Text(size.name))],
    ),
  ),
  GalleryEntry(
    'With an icon, and an icon alone',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        IButton(icon: const IIcon(IspaIcons.plus), variant: IButtonVariant.primary, onPressed: () {}, child: const Text('New product')),
        IButton(shape: IButtonShape.square, semanticLabel: 'Edit', onPressed: () {}, icon: const IIcon(IspaIcons.pencil)),
        IButton(shape: IButtonShape.round, semanticLabel: 'Search', onPressed: () {}, icon: const IIcon(IspaIcons.search)),
      ],
    ),
  ),
  GalleryEntry(
    'Destructive',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        for (final variant in [IButtonVariant.primary, IButtonVariant.neutral, IButtonVariant.text])
          IButton(danger: true, variant: variant, onPressed: () {}, child: const Text('Delete')),
      ],
    ),
  ),
  GalleryEntry('Loading and done', (context) => const _Saves()),
  GalleryEntry('Disabled', (context) => const IButton(onPressed: null, variant: IButtonVariant.primary, child: Text('Save'))),
  GalleryEntry(
    'As wide as the page',
    (context) => IButton(block: true, variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Continue')),
  ),
];

class _Saves extends StatefulWidget {
  const _Saves();

  @override
  State<_Saves> createState() => _SavesState();
}

class _SavesState extends State<_Saves> {
  int _step = 0;

  Future<void> _save() async {
    setState(() => _step = 1);
    await Future<void>.delayed(const Duration(milliseconds: 1200));
    if (mounted) setState(() => _step = 2);
    await Future<void>.delayed(const Duration(milliseconds: 1500));
    if (mounted) setState(() => _step = 0);
  }

  @override
  Widget build(BuildContext context) => IButton(
    variant: IButtonVariant.primary,
    loading: _step == 1,
    done: _step == 2,
    onPressed: _save,
    child: Text(_step == 2 ? 'Saved' : 'Save'),
  );
}
