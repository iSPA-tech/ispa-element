import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundation/size.dart';
import '../theme/theme.dart';

enum IProgressType { line, circle }

enum IProgressStatus { normal, active, success, exception }

/// The colours a progress bar can be given, by their token names.
enum IProgressColor { primary, success, warning, danger, info }

/// How far a task has come, as a line or a ring, with the percentage beside it.
///
/// Contract: packages/contracts/components/progress.md
class IProgress extends StatelessWidget {
  const IProgress({
    super.key,
    this.percent = 0,
    this.type = IProgressType.line,
    this.status = IProgressStatus.normal,
    this.showInfo = true,
    this.size = IspaSize.base,
    this.strokeColor,
    this.label,
  });

  /// 0 to 100; anything outside is cut off.
  final double percent;
  final IProgressType type;
  final IProgressStatus status;
  final bool showInfo;

  /// `xs` and `sm` are the small bar and ring.
  final IspaSize size;
  final IProgressColor? strokeColor;

  /// What a screen reader calls it.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final value = percent.isFinite ? percent.clamp(0.0, 100.0) : 0.0;
    final tone =
        strokeColor ??
        switch (status) {
          IProgressStatus.exception => IProgressColor.danger,
          IProgressStatus.success => IProgressColor.success,
          _ => value >= 100 ? IProgressColor.success : IProgressColor.primary,
        };
    final color = switch (tone) {
      // The primary fill is too dark to see on the dark track.
      IProgressColor.primary => theme.isDark ? colors.primaryInk : colors.primary,
      IProgressColor.success => colors.success,
      IProgressColor.warning => colors.warning,
      IProgressColor.danger => colors.danger,
      IProgressColor.info => colors.info,
    };
    final small = size == IspaSize.xs || size == IspaSize.sm;
    final text = '${value.round()}%';
    final duration = IspaTheme.durationOf(context, (m) => m.slow);
    Widget moving(Widget Function(double part) build) => TweenAnimationBuilder<double>(
      tween: Tween(end: value / 100),
      duration: duration,
      curve: theme.motion.smoothCurve,
      builder: (context, part, _) => build(part),
    );

    final Widget drawing;
    if (type == IProgressType.circle) {
      final diameter = small ? 80.0 : 120.0;
      drawing = SizedBox.square(
        dimension: diameter,
        child: moving(
          (part) => CustomPaint(
            painter: _ArcPainter(part, colors.border, color),
            child: showInfo
                ? Padding(
                    padding: const EdgeInsets.all(14),
                    child: Center(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(text, style: theme.text(small ? 15 : 22, weight: FontWeight.w500, tabular: true)),
                      ),
                    ),
                  )
                : null,
          ),
        ),
      );
    } else {
      drawing = Row(
        spacing: 8,
        children: [
          Expanded(
            child: Container(
              height: small ? 6 : 8,
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(color: colors.border, borderRadius: BorderRadius.circular(999)),
              child: moving(
                (part) => FractionallySizedBox(
                  alignment: AlignmentDirectional.centerStart,
                  widthFactor: part,
                  child: DecoratedBox(
                    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(999)),
                  ),
                ),
              ),
            ),
          ),
          if (showInfo)
            ConstrainedBox(
              constraints: const BoxConstraints(minWidth: 40),
              child: Text(
                text,
                textAlign: TextAlign.end,
                style: theme.text(15, color: colors.inkMuted, tabular: true),
              ),
            ),
        ],
      );
    }
    return Semantics(
      container: true,
      label: label ?? IspaTheme.textsOf(context)('ispa.progress.label', 'Progress'),
      value: text,
      child: ExcludeSemantics(child: drawing),
    );
  }
}

class _ArcPainter extends CustomPainter {
  const _ArcPainter(this.part, this.track, this.color);

  final double part;
  final Color track;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final width = size.width * 0.08;
    final box = (Offset.zero & size).deflate(width / 2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = width
      ..color = track;
    canvas.drawOval(box, paint);
    if (part <= 0) return;
    canvas.drawArc(
      box,
      -math.pi / 2,
      math.pi * 2 * part,
      false,
      paint
        ..strokeCap = StrokeCap.round
        ..color = color,
    );
  }

  @override
  bool shouldRepaint(_ArcPainter old) => old.part != part || old.track != track || old.color != color;
}
