import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

enum IDividerType { horizontal, vertical }

/// Where the text of a divider sits. From right to left, `left` is at the right.
enum IDividerOrientation { left, center, right }

/// Line between sections, optionally with a short text in it, or a vertical line between items on one row.
///
/// Contract: packages/contracts/components/divider.md
class IDivider extends StatelessWidget {
  const IDivider({
    super.key,
    this.type = IDividerType.horizontal,
    this.orientation = IDividerOrientation.center,
    this.dashed = false,
    this.child,
  });

  final IDividerType type;
  final IDividerOrientation orientation;
  final bool dashed;

  /// The text in a horizontal divider.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final color = theme.colors.border;
    Widget line(Size size) => CustomPaint(size: size, painter: _LinePainter(color, dashed));

    if (type == IDividerType.vertical) {
      return Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: line(Size(1, MediaQuery.textScalerOf(context).scale(14))));
    }
    final flat = line(const Size(double.infinity, 1));
    if (child == null) return Padding(padding: const EdgeInsets.symmetric(vertical: 24), child: flat);
    // The line next to the text is short, the other one takes the rest.
    Widget side(IDividerOrientation at) => orientation == at ? SizedBox(width: 24, child: flat) : Expanded(child: flat);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Row(
        spacing: 16,
        children: [
          side(IDividerOrientation.left),
          ConstrainedBox(
            constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.6),
            child: DefaultTextStyle(
              style: theme.text(16, weight: FontWeight.w500, height: 1.4),
              textAlign: TextAlign.center,
              child: child!,
            ),
          ),
          side(IDividerOrientation.right),
        ],
      ),
    );
  }
}

class _LinePainter extends CustomPainter {
  const _LinePainter(this.color, this.dashed);

  final Color color;
  final bool dashed;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    final flat = size.width >= size.height;
    final length = flat ? size.width : size.height;
    final dash = dashed ? 4.0 : length;
    for (var at = 0.0; at < length; at += dashed ? 7 : length) {
      final part = dash.clamp(0.0, length - at);
      canvas.drawRect(flat ? Rect.fromLTWH(at, 0, part, size.height) : Rect.fromLTWH(0, at, size.width, part), paint);
    }
  }

  @override
  bool shouldRepaint(_LinePainter old) => old.color != color || old.dashed != dashed;
}
