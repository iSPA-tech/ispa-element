import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// The turning ring of everything that loads. It is a drawing: what a screen reader says is the caller's.
class IspaRing extends StatefulWidget {
  const IspaRing({super.key, this.size = 24, this.color});

  final double size;

  /// Null takes the colour of the [IconTheme], which is the text colour of a button.
  final Color? color;

  @override
  State<IspaRing> createState() => _IspaRingState();
}

class _IspaRingState extends State<IspaRing> with SingleTickerProviderStateMixin {
  late final _turn = AnimationController(vsync: this, duration: const Duration(seconds: 1));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // With less movement the ring stands still. It has a gap, so it still reads as loading.
    final moves = !IspaTheme.reducedMotionOf(context);
    if (moves == _turn.isAnimating) return;
    moves ? _turn.repeat() : _turn.stop();
  }

  @override
  void dispose() {
    _turn.dispose();
    super.dispose();
  }

  // It turns without an end, so it paints by itself and leaves the page around it alone.
  @override
  Widget build(BuildContext context) => RepaintBoundary(
    child: RotationTransition(
      turns: _turn,
      child: CustomPaint(
        size: Size.square(widget.size),
        painter: _RingPainter(widget.color ?? IconTheme.of(context).color ?? IspaTheme.of(context).colors.primaryInk),
      ),
    ),
  );
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final width = math.max(1.5, size.shortestSide / 9);
    canvas.drawArc(
      (Offset.zero & size).deflate(width / 2),
      0,
      math.pi * 1.5,
      false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = width
        ..color = color,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color;
}
