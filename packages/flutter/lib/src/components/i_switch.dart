import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// The colour of the track. `neutral` is the `default` of the contract.
enum ISwitchColor { neutral, secondary, primary, success, warning, danger, info }

/// Where the switch stands beside its title: after it, or at the far edge.
enum ISwitchFloat { left, right }

/// On/off control with a sliding knob, an optional state text, and an optional title and description before it. The whole row is one target.
///
/// Contract: packages/contracts/components/switch.md
class ISwitch extends StatelessWidget {
  const ISwitch({
    super.key,
    required this.value,
    required this.onChanged,
    this.title,
    this.desc,
    this.textOn,
    this.textOff,
    this.size = IspaSize.base,
    this.loading = false,
    this.colorOn = ISwitchColor.success,
    this.colorOff = ISwitchColor.neutral,
    this.showIcon = false,
    this.float = ISwitchFloat.left,
    this.label,
    this.focusNode,
  });

  final bool value;

  /// Null disables the switch.
  final ValueChanged<bool>? onChanged;
  final String? title;
  final String? desc;

  /// The state, after the switch. With only [textOn] it shows in both states.
  final String? textOn;
  final String? textOff;

  /// `xs` and `sm` are small, `md` and `lg` big.
  final IspaSize size;

  /// A ring on the knob; presses are ignored.
  final bool loading;
  final ISwitchColor colorOn;
  final ISwitchColor colorOff;

  /// A check or a cross on the knob.
  final bool showIcon;
  final ISwitchFloat float;

  /// What a screen reader says, without a [title] or a form item.
  final String? label;
  final FocusNode? focusNode;

  static Color _tone(IspaColors c, ISwitchColor tone) => switch (tone) {
    ISwitchColor.neutral => c.borderStrong,
    ISwitchColor.secondary => c.inkFaint,
    ISwitchColor.primary => c.primary,
    ISwitchColor.success => c.success,
    ISwitchColor.warning => c.warning,
    ISwitchColor.danger => c.danger,
    ISwitchColor.info => c.info,
  };

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final field = IspaField.of(context, label: title ?? label);
    final enabled = onChanged != null;
    final state = value ? textOn : (textOff ?? textOn);
    final (width, height, knob) = switch (size) {
      IspaSize.xs || IspaSize.sm => (40.0, 20.0, 20.0),
      IspaSize.base => (44.0, 24.0, 20.0),
      IspaSize.md || IspaSize.lg => (48.0, 28.0, 24.0),
    };
    final small = width == 40;
    final travel = width - knob - (small ? 0 : 4);
    final duration = IspaTheme.durationOf(context, (m) => m.base);
    final track = _tone(colors, value ? colorOn : colorOff);
    final hasText = title != null || desc != null;

    Widget control(bool focused) => IspaFocusRing(
      visible: focused,
      radius: height / 2,
      child: Opacity(
        opacity: enabled && !loading ? 1 : 0.5,
        child: SizedBox(
          width: width,
          height: height,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Positioned.fill(
                child: AnimatedContainer(
                  duration: duration,
                  curve: theme.motion.standardCurve,
                  margin: EdgeInsets.all(small ? 2 : 0),
                  decoration: BoxDecoration(color: track, borderRadius: BorderRadius.circular(height / 2)),
                ),
              ),
              AnimatedPositionedDirectional(
                duration: duration,
                curve: theme.motion.springCurve,
                start: (small ? 0 : 2) + (value ? travel : 0),
                top: (height - knob) / 2,
                width: knob,
                height: knob,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFFFFF),
                    shape: BoxShape.circle,
                    border: knob == height || knob == 24 ? Border.all(color: colors.border) : null,
                    boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 3, offset: Offset(0, 1))],
                  ),
                  child: Center(
                    child: loading
                        ? IspaRing(size: knob - 8, color: const Color(0xFF64748B))
                        : (showIcon
                              ? IIcon(value ? IspaIcons.check : IspaIcons.close, size: knob - 8, color: const Color(0xFF475569))
                              : null),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );

    final heading = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null) Text(title!, style: theme.text(16, weight: FontWeight.w500, height: 1.4)),
        if (desc != null) Text(desc!, style: theme.text(14, color: colors.inkMuted, height: 1.4)),
      ],
    );
    final name = [?field.label, ?state].join(', ');
    return Semantics(
      container: true,
      toggled: value,
      enabled: enabled && !loading,
      label: name.isEmpty ? null : name,
      value: loading ? texts('ispa.spin.loading', 'Loading') : null,
      hint: [?desc, ?field.message].join('. '),
      isRequired: field.required ? true : null,
      validationResult: field.validation,
      child: IspaPressable(
        onPressed: !enabled ? null : (loading ? () {} : () => onChanged!(!value)),
        enabled: enabled,
        focusNode: focusNode,
        builder: (context, press) => ExcludeSemantics(
          child: Padding(
            padding: EdgeInsets.symmetric(vertical: hasText ? 4 : 0),
            child: Row(
              mainAxisSize: hasText ? MainAxisSize.max : MainAxisSize.min,
              spacing: 12,
              children: [
                if (hasText)
                  if (float == ISwitchFloat.right) Expanded(child: heading) else Flexible(child: heading),
                control(press.focused),
                if (state != null)
                  Flexible(
                    child: Text(
                      state,
                      style: theme.text(15, weight: FontWeight.w500, color: value ? colors.ink : colors.inkMuted),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
