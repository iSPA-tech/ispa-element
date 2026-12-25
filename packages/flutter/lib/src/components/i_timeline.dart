import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// The colour of the dot of an item.
enum ITimelineColor { blue, green, red, gray, processing, success, warning, error }

/// One event of a timeline.
class ITimelineItem extends StatelessWidget {
  const ITimelineItem({super.key, this.color = ITimelineColor.blue, this.customColor, required this.child});

  final ITimelineColor color;

  /// A colour of your own, in place of [color].
  final Color? customColor;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final scope = context.dependOnInheritedWidgetOfExactType<_Place>();
    final progress = scope?.progress ?? false;
    final dot = progress
        ? colors.primary
        : customColor ??
              switch (color) {
                ITimelineColor.blue || ITimelineColor.processing => colors.info,
                ITimelineColor.green || ITimelineColor.success => colors.success,
                ITimelineColor.red || ITimelineColor.error => colors.danger,
                ITimelineColor.warning => colors.warning,
                ITimelineColor.gray => colors.borderStrong,
              };
    final last = scope?.last ?? true;
    // The middle of the first line of text.
    final middle = MediaQuery.textScalerOf(context).scale(15) * 1.45 / 2;
    return Semantics(
      container: true,
      role: SemanticsRole.listItem,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          if (!last)
            PositionedDirectional(
              start: 6,
              top: middle + 8,
              // It runs into the next item, up to its dot.
              bottom: 8 - middle,
              child: SizedBox(width: 2, child: ColoredBox(color: progress ? colors.primary : colors.border)),
            ),
          PositionedDirectional(
            start: 2,
            top: middle - 5,
            child: Container(
              width: 10,
              height: 10,
              decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
            ),
          ),
          Padding(
            padding: EdgeInsetsDirectional.only(start: 26, bottom: last ? 0 : 20),
            child: SizedBox(
              width: double.infinity,
              child: DefaultTextStyle.merge(style: theme.text(15, height: 1.45), child: child),
            ),
          ),
        ],
      ),
    );
  }
}

/// A list of events in order, each with a coloured dot on a line.
///
/// Contract: packages/contracts/components/timeline.md
class ITimeline extends StatelessWidget {
  const ITimeline({super.key, this.progress = false, required this.children});

  /// The dots and the line take the primary colour, as of a list that is read to its end.
  final bool progress;
  final List<ITimelineItem> children;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    explicitChildNodes: true,
    role: SemanticsRole.list,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [for (final (i, item) in children.indexed) _Place(progress: progress, last: i == children.length - 1, child: item)],
    ),
  );
}

class _Place extends InheritedWidget {
  const _Place({required this.progress, required this.last, required super.child});

  final bool progress;
  final bool last;

  @override
  bool updateShouldNotify(_Place old) => old.progress != progress || old.last != last;
}
