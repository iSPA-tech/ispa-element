import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// The colours of a badge. `neutral` is the `default` of the contract.
enum IBadgeVariant { neutral, primary, secondary, success, warning, danger, error, info, none }

/// Small pill label in a status colour, with an optional leading dot and an optional remove button.
///
/// Contract: packages/contracts/components/badge.md
class IBadge extends StatelessWidget {
  const IBadge({
    super.key,
    required this.child,
    this.variant = IBadgeVariant.neutral,
    this.size = IspaSize.base,
    this.dot = false,
    this.dismissible = false,
    this.onDismiss,
  });

  final Widget child;

  /// [IBadgeVariant.none] has no fill and no edge and takes the text colour around it.
  final IBadgeVariant variant;

  /// `xs` and `sm` are the small badge, `base` and `md` the middle one, `lg` the large one.
  final IspaSize size;
  final bool dot;

  /// Ends with a remove button. The badge stays until the app takes it away.
  final bool dismissible;
  final VoidCallback? onDismiss;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final c = theme.colors;
    const clear = Color(0x00000000);
    final (Color fill, Color ink, Color edge) = switch (variant) {
      IBadgeVariant.neutral => (c.surface, c.ink, c.borderStrong),
      IBadgeVariant.secondary => (c.surfaceSunken, c.ink, c.border),
      IBadgeVariant.primary => (c.primarySoft, c.primaryInk, clear),
      IBadgeVariant.success => (c.successSoft, c.successInk, clear),
      IBadgeVariant.warning => (c.warningSoft, c.warningInk, clear),
      IBadgeVariant.danger || IBadgeVariant.error => (c.dangerSoft, c.dangerInk, clear),
      IBadgeVariant.info => (c.infoSoft, c.infoInk, clear),
      IBadgeVariant.none => (clear, DefaultTextStyle.of(context).style.color ?? c.ink, clear),
    };
    final (double height, double fontSize, double side) = switch (size) {
      IspaSize.xs || IspaSize.sm => (26, 13, 8),
      IspaSize.base || IspaSize.md => (28, 14, 12),
      IspaSize.lg => (34, 16, 16),
    };
    return IspaPill(
      fill: fill,
      edge: edge,
      ink: ink,
      minHeight: height,
      radius: 999,
      style: theme.text(fontSize, weight: FontWeight.w500, color: ink, height: 1.25),
      padding: side,
      leading: dot
          ? Container(
              width: size == IspaSize.lg ? 8 : 6,
              height: size == IspaSize.lg ? 8 : 6,
              decoration: BoxDecoration(color: ink, shape: BoxShape.circle),
            )
          : null,
      closeLabel: dismissible ? IspaTheme.textsOf(context)('ispa.badge.remove', 'Remove') : null,
      onClose: onDismiss,
      child: child,
    );
  }
}

/// The drawing that [IBadge] and a tag share: a small filled label that may end in a cross.
///
/// The cross has a target of 48 by 48. It lies over the end of the label, so the label stays as small as it is drawn.
class IspaPill extends StatelessWidget {
  const IspaPill({
    super.key,
    required this.child,
    required this.fill,
    required this.edge,
    required this.ink,
    required this.style,
    required this.minHeight,
    required this.radius,
    required this.padding,
    this.leading,
    this.closeLabel,
    this.onClose,
  });

  final Widget child;
  final Color fill;
  final Color edge;
  final Color ink;
  final TextStyle style;
  final double minHeight;
  final double radius;

  /// At the start and the end.
  final double padding;
  final Widget? leading;

  /// Null leaves the cross out.
  final String? closeLabel;
  final VoidCallback? onClose;

  @override
  Widget build(BuildContext context) {
    final closes = closeLabel != null;
    final pill = Container(
      constraints: BoxConstraints(minHeight: minHeight),
      padding: EdgeInsetsDirectional.only(start: padding, end: closes ? 4 : padding),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: edge),
      ),
      child: IconTheme(
        data: IconThemeData(size: style.fontSize, color: ink),
        child: DefaultTextStyle(
          style: style,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 4,
            children: [
              ?leading,
              Flexible(child: child),
              if (closes) const SizedBox(width: 16),
            ],
          ),
        ),
      ),
    );
    if (!closes) return pill;
    return ConstrainedBox(
      constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
      child: Stack(
        alignment: AlignmentDirectional.centerStart,
        children: [
          Padding(padding: const EdgeInsetsDirectional.only(end: 8), child: pill),
          PositionedDirectional(
            end: 0,
            top: 0,
            bottom: 0,
            width: 48,
            child: Semantics(
              container: true,
              button: true,
              enabled: onClose != null,
              label: closeLabel,
              child: IspaPressable(
                onPressed: onClose,
                tapTarget: Size.zero,
                builder: (context, state) => Padding(
                  padding: const EdgeInsetsDirectional.only(start: 20, end: 12),
                  child: Center(
                    child: IspaFocusRing(
                      visible: state.focused,
                      radius: 8,
                      gap: 0,
                      child: Container(
                        width: 16,
                        height: 16,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: ink.withValues(alpha: state.active ? 0.15 : 0),
                          shape: BoxShape.circle,
                        ),
                        child: IIcon(IspaIcons.close, size: 12, color: ink),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
