import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// Fades the ends of a row that scrolls sideways, each only while something is hidden beyond it, so that a row that is cut off looks cut off.
///
/// It reads the scrolling of [child] by itself. A row that fits, or stands at an end, is painted without a mask.
class IspaEdgeFade extends StatefulWidget {
  const IspaEdgeFade({super.key, required this.child});

  /// A sideways scroll view.
  final Widget child;

  @override
  State<IspaEdgeFade> createState() => _IspaEdgeFadeState();
}

class _IspaEdgeFadeState extends State<IspaEdgeFade> {
  /// How far each end is faded, from 0 to 1, by what is hidden on the left and on the right.
  final _hidden = ValueNotifier<({double left, double right})>((left: 0, right: 0));

  @override
  void dispose() {
    _hidden.dispose();
    super.dispose();
  }

  bool _read(ScrollMetrics metrics) {
    // A list below this one, inside a tab for example, is not this row.
    if (metrics.axis != Axis.horizontal || !metrics.hasContentDimensions) return false;
    double part(double extent) => (extent / _RenderEdgeFade.length).clamp(0, 1);
    final (before, after) = (part(metrics.extentBefore), part(metrics.extentAfter));
    _hidden.value = metrics.axisDirection == AxisDirection.right ? (left: before, right: after) : (left: after, right: before);
    return false;
  }

  @override
  Widget build(BuildContext context) => NotificationListener<ScrollMetricsNotification>(
    onNotification: (n) => n.depth == 0 && _read(n.metrics),
    child: NotificationListener<ScrollUpdateNotification>(
      onNotification: (n) => n.depth == 0 && _read(n.metrics),
      child: _EdgeFade(hidden: _hidden, child: widget.child),
    ),
  );
}

class _EdgeFade extends SingleChildRenderObjectWidget {
  const _EdgeFade({required this.hidden, super.child});

  final ValueNotifier<({double left, double right})> hidden;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderEdgeFade(hidden);
}

class _RenderEdgeFade extends RenderProxyBox {
  _RenderEdgeFade(this._hidden);

  /// The length of a fade: half of that on the web, so that less of a label that can still be read is under it.
  static const length = 16.0;

  final ValueNotifier<({double left, double right})> _hidden;
  bool _masked = false;

  @override
  bool get alwaysNeedsCompositing => _masked;

  void _changed() {
    final masked = _hidden.value.left > 0 || _hidden.value.right > 0;
    if (masked != _masked) {
      _masked = masked;
      markNeedsCompositingBitsUpdate();
    }
    markNeedsPaint();
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _hidden.addListener(_changed);
  }

  @override
  void detach() {
    _hidden.removeListener(_changed);
    super.detach();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    if (!_masked) {
      layer = null;
      super.paint(context, offset);
      return;
    }
    Color ink(double hidden) => const Color(0xFF000000).withValues(alpha: 1 - hidden);
    final end = math.min(length / size.width, 0.5);
    layer = (layer as ShaderMaskLayer? ?? ShaderMaskLayer())
      ..shader = LinearGradient(
        colors: [ink(_hidden.value.left), ink(0), ink(0), ink(_hidden.value.right)],
        stops: [0, end, 1 - end, 1],
      ).createShader(Offset.zero & size)
      ..maskRect = offset & size
      ..blendMode = BlendMode.dstIn;
    context.pushLayer(layer!, super.paint, offset);
  }
}
