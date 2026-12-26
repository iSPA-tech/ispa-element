import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Grey lines with a moving band that stand in for content while it loads.
///
/// Contract: packages/contracts/components/skeleton.md
class ISkeleton extends StatefulWidget {
  const ISkeleton({super.key, this.lines = 3, this.avatar = false, this.loading = true, this.active = true, this.child});

  /// The number of lines; the last of several is shorter.
  final int lines;

  /// A round block before the lines.
  final bool avatar;

  /// False shows [child] instead.
  final bool loading;

  /// Whether the band moves. It never does when the system asks for less movement.
  final bool active;
  final Widget? child;

  @override
  State<ISkeleton> createState() => _ISkeletonState();
}

class _ISkeletonState extends State<ISkeleton> with SingleTickerProviderStateMixin {
  late final _sweep = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600));

  bool get _moves => widget.loading && widget.active && !IspaTheme.reducedMotionOf(context);

  void _run() {
    if (_moves == _sweep.isAnimating) return;
    _moves ? _sweep.repeat() : _sweep.stop();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _run();
  }

  @override
  void didUpdateWidget(ISkeleton old) {
    super.didUpdateWidget(old);
    _run();
  }

  @override
  void dispose() {
    _sweep.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.loading) return widget.child ?? const SizedBox.shrink();
    final colors = IspaTheme.of(context).colors;
    final count = widget.lines < 1 ? 1 : widget.lines;
    return Semantics(
      container: true,
      liveRegion: true,
      label: IspaTheme.textsOf(context)('ispa.skeleton.loading', 'Loading'),
      // The band moves without an end, so it paints by itself and leaves the page around it alone.
      child: RepaintBoundary(
        child: AnimatedBuilder(
          animation: _sweep,
          builder: (context, _) {
            BoxDecoration look({BoxShape shape = BoxShape.rectangle}) => BoxDecoration(
              shape: shape,
              borderRadius: shape == BoxShape.circle ? null : BorderRadius.circular(4),
              color: _moves ? null : colors.border,
              gradient: _moves
                  ? LinearGradient(colors: [colors.border, colors.surfaceSunken, colors.border], transform: _Slide(_sweep.value * 2 - 1))
                  : null,
            );
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                if (widget.avatar) Container(width: 40, height: 40, decoration: look(shape: BoxShape.circle)),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 10,
                      children: [
                        for (var i = 0; i < count; i++)
                          FractionallySizedBox(
                            widthFactor: count > 1 && i == count - 1 ? 0.6 : 1,
                            child: Container(height: 12, decoration: look()),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _Slide extends GradientTransform {
  const _Slide(this.by);

  /// In widths of the block.
  final double by;

  @override
  Matrix4 transform(Rect bounds, {TextDirection? textDirection}) => Matrix4.translationValues(bounds.width * by, 0, 0);
}
