import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// The looks of a button. `neutral` is the `default` of the contract, a word that Dart keeps for itself.
enum IButtonVariant { neutral, primary, ghost, success, warning, danger, info, link, text, dashed }

/// [round] and [square] are for a button with an icon alone.
enum IButtonShape { standard, square, round }

/// Action button with colour variants, five sizes, a loading and a done state.
///
/// Contract: packages/contracts/components/button.md
class IButton extends StatelessWidget {
  const IButton({
    super.key,
    this.child,
    required this.onPressed,
    this.onLongPress,
    this.variant = IButtonVariant.neutral,
    this.size = IspaSize.base,
    this.shape = IButtonShape.standard,
    this.loading = false,
    this.done = false,
    this.block = false,
    this.danger = false,
    this.icon,
    this.trailing,
    this.semanticLabel,
    this.focusNode,
    this.autofocus = false,
  }) : assert(child != null || semanticLabel != null, 'A button without a text needs a semanticLabel.');

  /// The label. Leave it out for an icon alone, with a [semanticLabel].
  final Widget? child;

  /// Null disables the button.
  final VoidCallback? onPressed;
  final VoidCallback? onLongPress;
  final IButtonVariant variant;
  final IspaSize size;
  final IButtonShape shape;

  /// Busy: it keeps the focus and ignores presses, and a spinner takes the place of the icon.
  final bool loading;

  /// The action is finished: a check takes the place of the icon and the button turns to the success colours.
  final bool done;

  /// As wide as its parent.
  final bool block;

  /// A destructive action, red in the style of the variant.
  final bool danger;
  final Widget? icon;
  final Widget? trailing;

  /// What a screen reader says instead of the label.
  final String? semanticLabel;
  final FocusNode? focusNode;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final enabled = onPressed != null;
    final look = _look(theme);
    final radius = shape == IButtonShape.round ? size.height : theme.radius;
    final lead = loading ? IspaRing(size: size.icon, color: look.ink) : (done ? const IIcon(IspaIcons.check) : icon);
    return Semantics(
      container: true,
      button: true,
      enabled: enabled && !loading,
      label: semanticLabel,
      // The spinner says nothing by itself: a busy button is read as one that is loading, a finished one as done.
      value: loading ? texts('ispa.spin.loading', 'Loading') : (done ? texts('ispa.button.done', 'Done') : null),
      child: IspaPressable(
        // A busy button stays in the focus order and does nothing.
        onPressed: loading ? () {} : onPressed,
        onLongPress: loading ? null : onLongPress,
        enabled: enabled,
        focusNode: focusNode,
        autofocus: autofocus,
        builder: (context, state) {
          final active = state.active && !loading;
          return AnimatedOpacity(
            opacity: enabled && !loading ? 1 : 0.4,
            duration: IspaTheme.durationOf(context, (m) => m.fast),
            child: IspaFocusRing(
              visible: state.focused,
              radius: radius,
              child: CustomPaint(
                foregroundPainter: variant == IButtonVariant.dashed ? _DashedEdge(look.edge ?? colors.borderStrong, theme.radius) : null,
                child: AnimatedContainer(
                  duration: IspaTheme.durationOf(context, (m) => m.fast),
                  curve: theme.motion.standardCurve,
                  width: block ? double.infinity : (shape == IButtonShape.standard ? null : size.height),
                  constraints: BoxConstraints(minHeight: size.height),
                  padding: shape == IButtonShape.standard ? EdgeInsets.symmetric(horizontal: size.padding, vertical: 4) : EdgeInsets.zero,
                  decoration: BoxDecoration(
                    color: active ? look.active : look.fill,
                    borderRadius: BorderRadius.circular(radius),
                    border: look.edge == null || variant == IButtonVariant.dashed ? null : Border.all(color: look.edge!),
                  ),
                  child: IconTheme(
                    data: IconThemeData(size: size.icon, color: look.ink),
                    child: DefaultTextStyle(
                      style: theme.text(size.fontSize, weight: FontWeight.w500, color: look.ink, height: 1.25),
                      textAlign: TextAlign.center,
                      child: ExcludeSemantics(
                        excluding: semanticLabel != null,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          mainAxisAlignment: MainAxisAlignment.center,
                          spacing: size.gap,
                          children: [
                            ?lead,
                            if (child != null) Flexible(child: child!),
                            ?trailing,
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  ({Color fill, Color active, Color ink, Color? edge}) _look(IspaThemeData theme) {
    final c = theme.colors;
    const none = Color(0x00000000);
    if (done && onPressed != null) {
      return switch (variant) {
        IButtonVariant.primary => (fill: c.success, active: c.success, ink: const Color(0xFFFFFFFF), edge: null),
        IButtonVariant.neutral || IButtonVariant.dashed => (fill: c.surface, active: c.successSoft, ink: c.successInk, edge: c.success),
        IButtonVariant.ghost ||
        IButtonVariant.text ||
        IButtonVariant.link => (fill: none, active: c.successSoft, ink: c.successInk, edge: null),
        _ => (fill: c.successSoft, active: c.successSoft, ink: c.successInk, edge: null),
      };
    }
    if (danger) {
      switch (variant) {
        case IButtonVariant.primary:
          return (fill: c.danger, active: Color.lerp(c.danger, const Color(0xFF000000), 0.12)!, ink: const Color(0xFFFFFFFF), edge: null);
        case IButtonVariant.neutral || IButtonVariant.dashed:
          return (fill: c.surface, active: c.dangerSoft, ink: c.dangerInk, edge: c.danger);
        case IButtonVariant.ghost || IButtonVariant.text || IButtonVariant.link:
          return (fill: none, active: c.dangerSoft, ink: c.dangerInk, edge: null);
        default:
          break;
      }
    }
    ({Color fill, Color active, Color ink, Color? edge}) soft(Color fill, Color ink) =>
        (fill: fill, active: Color.alphaBlend(ink.withValues(alpha: 0.1), fill), ink: ink, edge: null);
    return switch (variant) {
      IButtonVariant.neutral => (
        fill: c.surface,
        active: theme.isDark ? c.surfaceHover : c.surfaceSunken,
        ink: c.ink,
        edge: c.borderStrong,
      ),
      IButtonVariant.primary => (fill: c.primary, active: c.primaryHover, ink: c.onPrimary, edge: null),
      IButtonVariant.ghost => (fill: none, active: c.ink.withValues(alpha: 0.08), ink: c.inkMuted, edge: null),
      IButtonVariant.text => (fill: none, active: c.ink.withValues(alpha: 0.08), ink: c.ink, edge: null),
      IButtonVariant.link => (fill: none, active: c.primaryInk.withValues(alpha: 0.08), ink: c.primaryInk, edge: null),
      IButtonVariant.dashed => (fill: c.surface, active: c.surfaceHover, ink: c.ink, edge: c.borderStrong),
      IButtonVariant.success => soft(c.successSoft, c.successInk),
      IButtonVariant.warning => soft(c.warningSoft, c.warningInk),
      IButtonVariant.danger => soft(c.dangerSoft, c.dangerInk),
      IButtonVariant.info => soft(c.infoSoft, c.infoInk),
    };
  }
}

class _DashedEdge extends CustomPainter {
  const _DashedEdge(this.color, this.radius);

  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = color;
    final edge = Path()..addRRect(RRect.fromRectAndRadius((Offset.zero & size).deflate(0.5), Radius.circular(radius)));
    for (final line in edge.computeMetrics()) {
      for (var at = 0.0; at < line.length; at += 7) {
        canvas.drawPath(line.extractPath(at, at + 4), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_DashedEdge old) => old.color != color || old.radius != radius;
}
