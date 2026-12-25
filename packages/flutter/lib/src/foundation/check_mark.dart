import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import 'icon.dart';
import 'pressable.dart';

/// The drawing of a checkbox: in a checkbox, in a tree and in a table with a selection. It has no semantics and takes no press.
class IspaCheckMark extends StatelessWidget {
  const IspaCheckMark({
    super.key,
    required this.checked,
    this.enabled = true,
    this.active = false,
    this.focused = false,
    this.invalid = false,
    this.size = 20,
  });

  /// Null is half checked.
  final bool? checked;
  final bool enabled;

  /// Pressed or under a mouse.
  final bool active;
  final bool focused;
  final bool invalid;
  final double size;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final filled = checked != false;
    final edge = invalid && !filled ? colors.danger : (enabled && (active || filled) ? colors.primary : colors.borderStrong);
    return IspaFocusRing(
      visible: focused,
      radius: 4,
      child: AnimatedContainer(
        duration: IspaTheme.durationOf(context, (m) => m.fast),
        curve: theme.motion.standardCurve,
        width: size,
        height: size,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: filled ? (enabled ? colors.primary : colors.borderStrong) : (enabled ? colors.surface : colors.surfaceSunken),
          borderRadius: BorderRadius.circular(4),
          border: Border.all(color: edge, width: active && !filled ? 1.5 : 1),
        ),
        child: filled
            ? IIcon(checked == null ? IspaIcons.minus : IspaIcons.check, size: size - 4, color: enabled ? colors.onPrimary : colors.surface)
            : null,
      ),
    );
  }
}
