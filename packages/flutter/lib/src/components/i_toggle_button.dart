import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// The icon of an [IToggleButton].
enum IToggleButtonIcon { heart, bookmark, star }

/// A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed and an optional count.
///
/// Contract: packages/contracts/components/toggle-button.md
class IToggleButton extends StatelessWidget {
  const IToggleButton({
    super.key,
    required this.label,
    required this.pressed,
    required this.onChanged,
    this.icon = IToggleButtonIcon.heart,
    this.count,
    this.loading = false,
    this.size = IspaSize.sm,
    this.focusNode,
  });

  /// The name of the button. It never changes with the state.
  final String label;
  final bool pressed;

  /// Null disables the button.
  final ValueChanged<bool>? onChanged;
  final IToggleButtonIcon icon;

  /// A number after the label. The app owns it and changes it with [pressed].
  final int? count;

  /// A save is in flight: presses are ignored.
  final bool loading;
  final IspaSize size;
  final FocusNode? focusNode;

  static const _paths = {
    IToggleButtonIcon.heart:
        'M10 17S3.75 13.2 2.3 9.25C1.35 6.6 3.1 3.75 5.85 3.75c1.65 0 3 .9 4.15 2.5 1.15-1.6 2.5-2.5 4.15-2.5 2.75 0 4.5 2.85 3.5 5.5C16.25 13.2 10 17 10 17z',
    IToggleButtonIcon.bookmark: 'M5.25 3h9.5a.75.75 0 0 1 .75.75V17.5L10 13.75 4.5 17.5V3.75A.75.75 0 0 1 5.25 3z',
    IToggleButtonIcon.star: 'M10 2.75l2.25 4.6 5 .75-3.6 3.5.85 5-4.5-2.4-4.5 2.4.85-5-3.6-3.5 5-.75z',
  };

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final enabled = onChanged != null;
    final tone = icon == IToggleButtonIcon.heart ? colors.dangerInk : colors.primaryInk;
    final ink = !enabled ? colors.inkFaint : (pressed ? tone : colors.ink);
    final data = IspaIconData(_paths[icon]!, stroke: 1.5);
    final spoken = [if (count != null) '$count', if (loading) texts('ispa.spin.loading', 'Loading')].join(', ');
    return Semantics(
      container: true,
      button: true,
      toggled: pressed,
      enabled: enabled && !loading,
      label: label,
      value: spoken,
      child: IspaPressable(
        // A busy button stays in the focus order and does nothing.
        onPressed: !enabled ? null : (loading ? () {} : () => onChanged!(!pressed)),
        enabled: enabled,
        focusNode: focusNode,
        builder: (context, state) => ExcludeSemantics(
          child: Opacity(
            opacity: !enabled ? 0.4 : (loading ? 0.7 : 1),
            child: IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              child: Container(
                constraints: BoxConstraints(minHeight: size.height),
                padding: EdgeInsets.symmetric(horizontal: size.padding, vertical: 4),
                decoration: BoxDecoration(
                  color: state.active && !loading ? colors.surfaceSunken : colors.surface,
                  borderRadius: BorderRadius.circular(theme.radius),
                  border: Border.all(color: colors.borderStrong),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: size.gap,
                  children: [
                    // Pressed, the outline is filled: the same path drawn twice.
                    SizedBox.square(
                      dimension: size.icon + 2,
                      child: Stack(
                        children: [
                          if (pressed) IIcon(IspaIconData(_paths[icon]!), size: size.icon + 2, color: ink),
                          IIcon(data, size: size.icon + 2, color: ink),
                        ],
                      ),
                    ),
                    Flexible(
                      child: Text(label, style: theme.text(size.fontSize, color: ink, height: 1.25)),
                    ),
                    if (count case final count?)
                      ConstrainedBox(
                        constraints: BoxConstraints(minWidth: MediaQuery.textScalerOf(context).scale(size.fontSize) * 1.8),
                        child: Text('$count', style: theme.text(size.fontSize, color: ink, height: 1.25, tabular: true)),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
