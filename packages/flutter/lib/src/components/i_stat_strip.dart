import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Tells a tile that it is a cell of a strip, and gives it the locale of the strip.
@internal
class IStatStripScope extends InheritedWidget {
  const IStatStripScope({super.key, required this.locale, required super.child});

  final String? locale;

  static IStatStripScope? of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<IStatStripScope>();

  @override
  bool updateShouldNotify(IStatStripScope old) => old.locale != locale;
}

/// One bordered band of stat tiles separated by hairlines.
///
/// Contract: packages/contracts/components/stat-strip.md
class IStatStrip extends StatelessWidget {
  const IStatStrip({super.key, this.cols = 6, this.locale, required this.children});

  /// The columns at the widest, 2 to 6. A phone shows two (one for 3).
  final int cols;

  /// The locale for the numbers of the tiles; the one of a tile wins.
  final String? locale;
  final List<Widget> children;

  int _columns(double width) {
    final asked = cols >= 2 && cols <= 6 ? cols : 6;
    return switch (asked) {
      2 => 2,
      3 => width >= 640 ? 3 : 1,
      4 => width >= 1024 ? 4 : 2,
      _ => width >= 1280 ? asked : (width >= 640 ? 3 : 2),
    };
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final radius = BorderRadius.circular(theme.cardRadius);
    return IStatStripScope(
      locale: locale,
      child: Container(
        foregroundDecoration: BoxDecoration(
          borderRadius: radius,
          border: Border.all(color: colors.border),
        ),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(color: colors.surface, borderRadius: radius),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final columns = _columns(constraints.maxWidth);
            // The gaps of one pixel show the colour behind them, which are the hairlines.
            return ColoredBox(
              color: colors.border,
              child: Column(
                spacing: 1,
                children: [
                  for (var at = 0; at < children.length; at += columns)
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: 1,
                        children: [
                          // An odd last tile of two columns fills the row.
                          for (var i = at; i < at + columns && i < children.length; i++) Expanded(child: children[i]),
                          if (columns > 2)
                            for (var i = children.length; i < at + columns; i++) Expanded(child: ColoredBox(color: colors.surface)),
                        ],
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
