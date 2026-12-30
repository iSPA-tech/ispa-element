import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// One chip of an [IChipGroup].
@immutable
class IChipOption<T> {
  const IChipOption({required this.value, required this.label, this.count, this.disabled = false});

  final T value;
  final String label;

  /// Shown after the label, as `(12)`.
  final int? count;
  final bool disabled;
}

/// Pills to pick one value, or several with [IChipGroup.multiple], such as a category filter.
///
/// Contract: packages/contracts/components/chip-group.md
class IChipGroup<T> extends StatelessWidget {
  const IChipGroup({
    super.key,
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
    this.hideLabel = false,
    this.size = IspaSize.base,
    this.wrap = true,
    this.clipBehavior = Clip.hardEdge,
  }) : multiple = false,
       values = const [],
       onValuesChanged = null;

  const IChipGroup.multiple({
    super.key,
    required this.label,
    required this.options,
    required this.values,
    required ValueChanged<List<T>>? onChanged,
    this.hideLabel = false,
    this.size = IspaSize.base,
    this.wrap = true,
    this.clipBehavior = Clip.hardEdge,
  }) : multiple = true,
       value = null,
       onChanged = null,
       onValuesChanged = onChanged;

  /// The name of the group.
  final String label;
  final List<IChipOption<T>> options;
  final bool multiple;

  /// The chosen value of a single group.
  final T? value;

  /// Null disables every chip.
  final ValueChanged<T>? onChanged;

  /// The chosen values of a [IChipGroup.multiple] group. They are given back in the order of [options], after those that have no option yet.
  final List<T> values;
  final ValueChanged<List<T>>? onValuesChanged;

  /// Keeps the label for screen readers only.
  final bool hideLabel;

  /// `xs` and `sm` are the small chips.
  final IspaSize size;

  /// False keeps one row that scrolls sideways and brings the chosen value into view.
  final bool wrap;

  /// Of the row that scrolls. [Clip.none] lets it go on over the padding of the page, up to the edge of the screen.
  final Clip clipBehavior;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final field = IspaField.of(context);
    final live = multiple ? onValuesChanged != null : onChanged != null;
    final chips = [
      for (final option in options)
        _Chip(
          option: option,
          multiple: multiple,
          small: size == IspaSize.xs || size == IspaSize.sm,
          checked: multiple ? values.contains(option.value) : value == option.value,
          onPressed: !live || option.disabled
              ? null
              : () {
                  if (!multiple) {
                    if (value != option.value) onChanged!(option.value);
                    return;
                  }
                  onValuesChanged!([
                    // A value without a chip (its option is not loaded yet) stays, first in the list.
                    for (final value in values)
                      if (!options.any((o) => o.value == value)) value,
                    for (final o in options)
                      if (values.contains(o.value) != (o.value == option.value)) o.value,
                  ]);
                },
        ),
    ];
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label,
      hint: field.message,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (!hideLabel)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: ExcludeSemantics(
                child: Text(label, style: theme.text(15, weight: FontWeight.w500, height: 1.4)),
              ),
            ),
          if (wrap)
            // Every chip has a tap target of 48 around it: with 44 of them drawn the gap between two rows is 8 as well.
            Wrap(spacing: 8, runSpacing: size == IspaSize.xs || size == IspaSize.sm ? 0 : 4, children: chips)
          else
            _ChipRow(
              clipBehavior: clipBehavior,
              chosen: multiple ? -1 : options.indexWhere((option) => option.value == value),
              children: chips,
            ),
        ],
      ),
    );
  }
}

/// One row that scrolls sideways, with the chip at [chosen] in view.
class _ChipRow extends StatefulWidget {
  const _ChipRow({required this.clipBehavior, required this.chosen, required this.children});

  final Clip clipBehavior;
  final int chosen;
  final List<Widget> children;

  @override
  State<_ChipRow> createState() => _ChipRowState();
}

class _ChipRowState extends State<_ChipRow> {
  final _scroll = ScrollController();
  final _keys = <GlobalKey>[];

  @override
  void initState() {
    super.initState();
    _reveal();
  }

  @override
  void didUpdateWidget(_ChipRow old) {
    super.didUpdateWidget(old);
    if (old.chosen != widget.chosen) _reveal(IspaTheme.durationOf(context, (m) => m.base));
  }

  void _reveal([Duration duration = Duration.zero]) => WidgetsBinding.instance.addPostFrameCallback((_) {
    final at = widget.chosen;
    final box = !mounted || at < 0 ? null : _keys[at].currentContext?.findRenderObject();
    // Only this row scrolls, never the page around it.
    if (box != null && _scroll.hasClients) _scroll.position.ensureVisible(box, alignment: 0.5, duration: duration);
  });

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    while (_keys.length < widget.children.length) {
      _keys.add(GlobalKey());
    }
    return SingleChildScrollView(
      controller: _scroll,
      scrollDirection: Axis.horizontal,
      clipBehavior: widget.clipBehavior,
      child: Row(
        spacing: 8,
        children: [for (final (i, child) in widget.children.indexed) KeyedSubtree(key: _keys[i], child: child)],
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({required this.option, required this.multiple, required this.small, required this.checked, required this.onPressed});

  final IChipOption<Object?> option;
  final bool multiple;
  final bool small;
  final bool checked;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final enabled = onPressed != null;
    final fontSize = small ? 14.0 : 15.0;
    final ink = checked ? colors.onPrimary : colors.ink;
    return Semantics(
      container: true,
      inMutuallyExclusiveGroup: multiple ? null : true,
      checked: checked,
      selected: multiple ? null : ispaChosen(checked),
      enabled: enabled,
      child: IspaPressable(
        onPressed: onPressed,
        enabled: enabled,
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: 24,
          child: Opacity(
            opacity: enabled ? 1 : 0.5,
            child: AnimatedContainer(
              duration: IspaTheme.durationOf(context, (m) => m.fast),
              curve: theme.motion.standardCurve,
              constraints: BoxConstraints(minHeight: small ? 36 : 44),
              padding: EdgeInsets.symmetric(horizontal: small ? 12 : 16, vertical: 6),
              decoration: BoxDecoration(
                color: checked ? colors.primary : (state.active ? colors.surfaceHover : colors.surface),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: checked || state.active ? colors.primary : colors.borderStrong),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 6,
                children: [
                  if (checked) IIcon(IspaIcons.check, size: 16, color: ink),
                  Flexible(
                    child: Text(option.label, style: theme.text(fontSize, color: ink, height: 1.3)),
                  ),
                  if (option.count case final count?)
                    Text('($count)', style: theme.text(13, color: checked ? colors.onPrimary : colors.inkMuted, tabular: true)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
