import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// A row of what stands at the start and what stands at the end: the end takes the width it needs, at most 55%, and the start gets the rest.
///
/// A [LayoutBuilder] could do it too, but a card with one cannot stand in a dialog or in a row of cards of equal height.
class IspaEnds extends MultiChildRenderObjectWidget {
  IspaEnds({super.key, required Widget start, Widget? end}) : super(children: [start, ?end]);

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderEnds(Directionality.of(context));

  @override
  void updateRenderObject(BuildContext context, covariant RenderObject renderObject) =>
      (renderObject as _RenderEnds).direction = Directionality.of(context);
}

class _Slot extends ContainerBoxParentData<RenderBox> {}

class _RenderEnds extends RenderBox with ContainerRenderObjectMixin<RenderBox, _Slot>, RenderBoxContainerDefaultsMixin<RenderBox, _Slot> {
  _RenderEnds(this._direction);

  static const _gap = 16.0;

  TextDirection _direction;
  set direction(TextDirection value) {
    if (value == _direction) return;
    _direction = value;
    markNeedsLayout();
  }

  RenderBox get _start => firstChild!;
  RenderBox? get _end => childAfter(_start);

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _Slot) child.parentData = _Slot();
  }

  /// What the end leaves for the start.
  double _rest(double width, double? end) => math.max(0, width - (end == null ? 0 : end + _gap));

  double _height(double width, double Function(RenderBox child, double width) of) {
    final ending = _end;
    final end = ending == null ? null : math.min(ending.getMaxIntrinsicWidth(double.infinity), width * 0.55);
    return math.max(of(_start, _rest(width, end)), ending == null ? 0 : of(ending, end!));
  }

  double _width(double Function(RenderBox child) of) => of(_start) + (_end == null ? 0 : of(_end!) + _gap);

  @override
  double computeMinIntrinsicWidth(double height) => _width((child) => child.getMinIntrinsicWidth(double.infinity));

  @override
  double computeMaxIntrinsicWidth(double height) => _width((child) => child.getMaxIntrinsicWidth(double.infinity));

  @override
  double computeMinIntrinsicHeight(double width) => _height(width, (child, width) => child.getMinIntrinsicHeight(width));

  @override
  double computeMaxIntrinsicHeight(double width) => _height(width, (child, width) => child.getMaxIntrinsicHeight(width));

  ({Size size, Size start, Size? end}) _place(BoxConstraints constraints, ChildLayouter layout) {
    final width = constraints.maxWidth;
    final end = _end == null ? null : layout(_end!, BoxConstraints(maxWidth: width * 0.55, maxHeight: constraints.maxHeight));
    final start = layout(
      _start,
      BoxConstraints.tightFor(width: _rest(width, end?.width)).enforce(BoxConstraints(maxHeight: constraints.maxHeight)),
    );
    return (size: constraints.constrain(Size(width, math.max(start.height, end?.height ?? 0))), start: start, end: end);
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) => _place(constraints, ChildLayoutHelper.dryLayoutChild).size;

  @override
  void performLayout() {
    final (:size, :start, :end) = _place(constraints, ChildLayoutHelper.layoutChild);
    this.size = size;
    final rtl = _direction == TextDirection.rtl;
    (_start.parentData! as _Slot).offset = Offset(rtl ? size.width - start.width : 0, (size.height - start.height) / 2);
    if (end != null) {
      (_end!.parentData! as _Slot).offset = Offset(rtl ? 0 : size.width - end.width, (size.height - end.height) / 2);
    }
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) => defaultHitTestChildren(result, position: position);

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);
}
