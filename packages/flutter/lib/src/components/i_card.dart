import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_skeleton.dart';

/// Bordered box that groups related content under an optional title bar. It takes the width of its parent.
///
/// Contract: packages/contracts/components/card.md
class ICard extends StatelessWidget {
  const ICard({
    super.key,
    this.title,
    this.extra,
    this.size = IspaDensity.standard,
    this.bordered = true,
    this.loading = false,
    this.child,
  });

  /// Cut after one line. Wrap it in a `Semantics(header: true)` when the card is a section of the page.
  final Widget? title;

  /// At the end of the title bar.
  final Widget? extra;
  final IspaDensity size;
  final bool bordered;

  /// Shows skeleton lines in place of the content.
  final bool loading;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final small = size == IspaDensity.small;
    final side = small ? 12.0 : 24.0;
    final head = title != null || extra != null;
    return Container(
      width: double.infinity,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(theme.cardRadius)),
      foregroundDecoration: bordered
          ? BoxDecoration(
              borderRadius: BorderRadius.circular(theme.cardRadius),
              border: Border.all(color: colors.border),
            )
          : null,
      child: DefaultTextStyle(
        style: theme.text(15, height: 1.5),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (head)
              Container(
                constraints: BoxConstraints(minHeight: small ? 44 : 56),
                padding: EdgeInsets.symmetric(horizontal: side, vertical: 4),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: colors.border)),
                ),
                child: _Head([
                  title == null
                      ? const SizedBox.shrink()
                      : DefaultTextStyle(
                          style: theme.text(small ? 15 : 17, weight: FontWeight.w600, height: 1.4),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          child: title!,
                        ),
                  ?extra,
                ]),
              ),
            Padding(padding: EdgeInsets.all(side), child: loading ? const ISkeleton(lines: 4) : child),
          ],
        ),
      ),
    );
  }
}

/// The title, and what stands at the end: that takes the width it needs, at most 55% of the card, and the title gets the rest.
///
/// A [LayoutBuilder] could do it too, but a card with one cannot stand in a dialog or in a row of cards of equal height.
class _Head extends MultiChildRenderObjectWidget {
  const _Head(List<Widget> children) : super(children: children);

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderHead(Directionality.of(context));

  @override
  void updateRenderObject(BuildContext context, _RenderHead renderObject) => renderObject.direction = Directionality.of(context);
}

class _Slot extends ContainerBoxParentData<RenderBox> {}

class _RenderHead extends RenderBox with ContainerRenderObjectMixin<RenderBox, _Slot>, RenderBoxContainerDefaultsMixin<RenderBox, _Slot> {
  _RenderHead(this._direction);

  static const _gap = 16.0;

  TextDirection _direction;
  set direction(TextDirection value) {
    if (value == _direction) return;
    _direction = value;
    markNeedsLayout();
  }

  RenderBox get _title => firstChild!;
  RenderBox? get _extra => childAfter(_title);

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _Slot) child.parentData = _Slot();
  }

  /// The width of the card head, and what the end leaves for the title.
  double _rest(double width, double? extra) => math.max(0, width - (extra == null ? 0 : extra + _gap));

  double _height(double width, double Function(RenderBox child, double width) of) {
    final extra = _extra;
    final end = extra == null ? null : math.min(extra.getMaxIntrinsicWidth(double.infinity), width * 0.55);
    return math.max(of(_title, _rest(width, end)), extra == null ? 0 : of(extra, end!));
  }

  double _width(double Function(RenderBox child) of) => of(_title) + (_extra == null ? 0 : of(_extra!) + _gap);

  @override
  double computeMinIntrinsicWidth(double height) => _width((child) => child.getMinIntrinsicWidth(double.infinity));

  @override
  double computeMaxIntrinsicWidth(double height) => _width((child) => child.getMaxIntrinsicWidth(double.infinity));

  @override
  double computeMinIntrinsicHeight(double width) => _height(width, (child, width) => child.getMinIntrinsicHeight(width));

  @override
  double computeMaxIntrinsicHeight(double width) => _height(width, (child, width) => child.getMaxIntrinsicHeight(width));

  ({Size size, Size title, Size? extra}) _place(BoxConstraints constraints, ChildLayouter layout) {
    final width = constraints.maxWidth;
    final extra = _extra == null ? null : layout(_extra!, BoxConstraints(maxWidth: width * 0.55, maxHeight: constraints.maxHeight));
    final title = layout(
      _title,
      BoxConstraints.tightFor(width: _rest(width, extra?.width)).enforce(BoxConstraints(maxHeight: constraints.maxHeight)),
    );
    return (size: constraints.constrain(Size(width, math.max(title.height, extra?.height ?? 0))), title: title, extra: extra);
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) => _place(constraints, ChildLayoutHelper.dryLayoutChild).size;

  @override
  void performLayout() {
    final (:size, :title, :extra) = _place(constraints, ChildLayoutHelper.layoutChild);
    this.size = size;
    final rtl = _direction == TextDirection.rtl;
    (_title.parentData! as _Slot).offset = Offset(rtl ? size.width - title.width : 0, (size.height - title.height) / 2);
    if (extra != null) {
      (_extra!.parentData! as _Slot).offset = Offset(rtl ? 0 : size.width - extra.width, (size.height - extra.height) / 2);
    }
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) => defaultHitTestChildren(result, position: position);

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);
}
