import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// The colour of a status dot. `neutral` is the `default` of the contract.
enum IBadgeCountStatus { neutral, success, processing, error, warning }

/// Count or dot on the top end corner of a widget, or a status dot with a text.
///
/// Contract: packages/contracts/components/badge-count.md
class IBadgeCount extends StatelessWidget {
  const IBadgeCount({
    super.key,
    this.child,
    this.count,
    this.dot = false,
    this.overflowCount = 99,
    this.showZero = false,
    this.status,
    this.text,
    this.offset = Offset.zero,
    this.semanticLabel,
  });

  /// What the count sits on. Without one the count stands alone.
  final Widget? child;

  /// A number, or a text that is shown as it is.
  final Object? count;
  final bool dot;

  /// Above this the count shows as `99+`.
  final int overflowCount;
  final bool showZero;

  /// A coloured dot before [text], in place of a count.
  final IBadgeCountStatus? status;
  final String? text;

  /// Moves the count from the corner: to the right and down, mirrored from right to left.
  final Offset offset;

  /// What a screen reader says in place of the number or the dot.
  final String? semanticLabel;

  String? get _shown {
    final given = count;
    if (given == null || given == '') return null;
    final n = given is num ? given : num.tryParse('$given');
    if (n == null) return '$given';
    if (n == 0 && !showZero) return null;
    if (n > overflowCount) return '$overflowCount+';
    return n == n.roundToDouble() ? '${n.round()}' : '$n';
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    if (status case final status?) {
      final color = switch (status) {
        IBadgeCountStatus.neutral => colors.inkFaint,
        IBadgeCountStatus.success => colors.success,
        IBadgeCountStatus.processing => colors.info,
        IBadgeCountStatus.error => colors.danger,
        IBadgeCountStatus.warning => colors.warning,
      };
      return Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          if (text case final text?) Flexible(child: Text(text, style: theme.text(15, height: 1.4))),
        ],
      );
    }

    final shown = _shown;
    Widget? mark;
    if (dot) {
      mark = Container(
        width: 10,
        height: 10,
        decoration: BoxDecoration(
          color: colors.danger,
          shape: BoxShape.circle,
          border: Border.all(color: colors.surface),
        ),
      );
    } else if (shown != null) {
      mark = Container(
        constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
        padding: const EdgeInsets.symmetric(horizontal: 6),
        decoration: BoxDecoration(
          color: colors.danger,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: colors.surface),
        ),
        child: Center(
          widthFactor: 1,
          heightFactor: 1,
          child: Text(
            shown,
            maxLines: 1,
            softWrap: false,
            style: theme.text(12, weight: FontWeight.w500, color: const Color(0xFFFFFFFF), height: 1.3, tabular: true),
          ),
        ),
      );
    }
    if (mark != null && semanticLabel != null) {
      mark = Semantics(label: semanticLabel, excludeSemantics: true, child: mark);
    }
    if (child == null) return mark ?? const SizedBox.shrink();
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return MergeSemantics(
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          child!,
          if (mark != null)
            PositionedDirectional(
              top: offset.dy,
              end: -offset.dx,
              child: FractionalTranslation(translation: Offset(rtl ? -0.5 : 0.5, -0.5), child: mark),
            ),
        ],
      ),
    );
  }
}
