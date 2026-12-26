import 'package:flutter/widgets.dart';

import '../foundation/check_mark.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// A box to tick. The box and its text are one target and one stop for a screen reader.
///
/// Contract: packages/contracts/components/checkbox.md
class ICheckbox extends StatelessWidget {
  const ICheckbox({
    super.key,
    required this.value,
    required this.onChanged,
    this.child,
    this.label,
    this.indeterminate = false,
    this.status,
    this.focusNode,
  });

  final bool value;

  /// Null disables the box.
  final ValueChanged<bool>? onChanged;

  /// The text beside the box.
  final Widget? child;

  /// What a screen reader says, for a box without a text and without a form item.
  final String? label;

  /// Shows a bar and is read as mixed. It is display only.
  final bool indeterminate;
  final IspaStatus? status;
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final field = IspaField.of(context, label: label, status: status);
    final enabled = onChanged != null;
    return Semantics(
      container: true,
      checked: indeterminate ? null : value,
      mixed: indeterminate ? true : null,
      enabled: enabled,
      label: field.label,
      hint: field.message,
      isRequired: field.required ? true : null,
      validationResult: field.validation,
      child: IspaPressable(
        onPressed: enabled ? () => onChanged!(!value) : null,
        enabled: enabled,
        focusNode: focusNode,
        builder: (context, state) => Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 10,
          children: [
            IspaCheckMark(
              checked: indeterminate ? null : value,
              enabled: enabled,
              active: state.active,
              focused: state.focused,
              invalid: field.invalid,
            ),
            if (child != null)
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: DefaultTextStyle(
                    style: theme.text(16, color: enabled ? theme.colors.ink : theme.colors.inkFaint, height: 1.4),
                    child: child!,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// One choice of an [ICheckboxGroup].
@immutable
class ICheckboxOption<T> {
  const ICheckboxOption({required this.value, required this.label, this.disabled = false});

  final T value;
  final String label;
  final bool disabled;
}

/// `neutral` draws boxes with their text, `chip` pills.
enum ICheckboxGroupLook { neutral, chip }

/// Boxes that hold the list of chosen values, in the order they were chosen.
///
/// Contract: packages/contracts/components/checkbox-group.md
class ICheckboxGroup<T> extends StatelessWidget {
  const ICheckboxGroup({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.look = ICheckboxGroupLook.neutral,
    this.max = 0,
    this.label,
    this.status,
  });

  final List<ICheckboxOption<T>> options;
  final List<T> value;

  /// Null disables every box.
  final ValueChanged<List<T>>? onChanged;
  final ICheckboxGroupLook look;

  /// The most boxes that can be chosen; 0 is no limit.
  final int max;
  final String? label;
  final IspaStatus? status;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final field = IspaField.of(context, label: label, status: status);
    final full = max > 0 && value.length >= max;

    Widget box(ICheckboxOption<T> option) {
      final checked = value.contains(option.value);
      final enabled = onChanged != null && !option.disabled && (checked || !full);
      final change = enabled ? (bool on) => onChanged!([...value.where((v) => v != option.value), if (on) option.value]) : null;
      // The items inside must not take the label of the form item again.
      return IspaFieldScope.none(
        child: look == ICheckboxGroupLook.neutral
            ? ICheckbox(value: checked, onChanged: change, status: field.status, child: Text(option.label))
            : _Chip(label: option.label, checked: checked, onPressed: change == null ? null : () => change(!checked)),
      );
    }

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: field.label,
      hint: field.message,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(spacing: look == ICheckboxGroupLook.chip ? 8 : 20, children: [for (final option in options) box(option)]),
          if (max > 0)
            // The line keeps its place, so nothing moves when it fills.
            Semantics(
              liveRegion: true,
              child: Visibility(
                visible: full,
                maintainSize: true,
                maintainAnimation: true,
                maintainState: true,
                child: Text(
                  texts('ispa.checkbox-group.max', 'You can choose up to {max}', {'max': max}),
                  style: theme.text(13, color: theme.colors.inkMuted),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({required this.label, required this.checked, required this.onPressed});

  final String label;
  final bool checked;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final enabled = onPressed != null;
    final ink = !enabled ? colors.inkFaint : (checked ? colors.onPrimary : colors.ink);
    return Semantics(
      container: true,
      checked: checked,
      enabled: enabled,
      child: IspaPressable(
        onPressed: onPressed,
        enabled: enabled,
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: 22,
          child: AnimatedContainer(
            duration: IspaTheme.durationOf(context, (m) => m.fast),
            constraints: const BoxConstraints(minHeight: 40),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            decoration: BoxDecoration(
              color: checked ? (enabled ? colors.primary : colors.surfaceSunken) : (state.active ? colors.surfaceHover : colors.surface),
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: checked && enabled ? colors.primary : colors.borderStrong),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 6,
              children: [
                if (checked) IIcon(IspaIcons.check, size: 16, color: ink),
                Flexible(
                  child: Text(label, style: theme.text(15, color: ink, height: 1.3)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
