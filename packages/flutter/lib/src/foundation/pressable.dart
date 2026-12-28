import 'dart:math' as math;

import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// `selected` for the [Semantics] of one option of several, beside its `checked`. VoiceOver is not told the state of a radio button and
/// only knows that something is selected; the other screen readers would say it twice. The radio of Flutter does the same.
bool? ispaChosen(bool? checked) => switch (defaultTargetPlatform) {
  TargetPlatform.iOS || TargetPlatform.macOS => checked,
  _ => null,
};

/// What the pointer and the focus are doing to a control.
@immutable
class IspaPressState {
  const IspaPressState({this.hovered = false, this.pressed = false, this.focused = false, this.enabled = true});

  final bool hovered;
  final bool pressed;

  /// The focus came from a keyboard, so it has to be seen.
  final bool focused;
  final bool enabled;

  /// A finger is on it or a mouse is over it.
  bool get active => enabled && (hovered || pressed);
}

/// The behaviour of everything that can be pressed: tap, long press, keyboard, hover, focus and a touch target of at least 48 by 48.
///
/// The semantics are the caller's: wrap it in a [Semantics] with the role, and pass the same [onPressed] there only when
/// [excludeFromSemantics] is set.
class IspaPressable extends StatefulWidget {
  const IspaPressable({
    super.key,
    required this.builder,
    this.onPressed,
    this.onLongPress,
    this.enabled = true,
    this.focusNode,
    this.autofocus = false,
    this.canRequestFocus = true,
    this.focusOnTap = false,
    this.tapTarget,
    this.excludeFromSemantics = false,
  });

  final Widget Function(BuildContext context, IspaPressState state) builder;
  final VoidCallback? onPressed;
  final VoidCallback? onLongPress;

  /// False when it is disabled. A busy control stays enabled with an [onPressed] that does nothing.
  final bool enabled;
  final FocusNode? focusNode;
  final bool autofocus;
  final bool canRequestFocus;

  /// A tap takes the focus, for what opens a panel out of a form. Without it the panel gives the focus back to the text field before it when
  /// it closes, and the keyboard comes up again.
  final bool focusOnTap;

  /// The least size of the target; null takes the one of the theme, [Size.zero] none.
  final Size? tapTarget;
  final bool excludeFromSemantics;

  @override
  State<IspaPressable> createState() => _IspaPressableState();
}

class _IspaPressableState extends State<IspaPressable> {
  bool _hovered = false;
  bool _pressed = false;
  bool _focused = false;

  bool get _live => widget.enabled && (widget.onPressed != null || widget.onLongPress != null);

  void _set(VoidCallback change) {
    if (mounted) setState(change);
  }

  void _press() {
    if (_live) widget.onPressed?.call();
  }

  @override
  void didUpdateWidget(IspaPressable old) {
    super.didUpdateWidget(old);
    // A control that is disabled under the finger gets no end of the press.
    if (!_live) _pressed = false;
  }

  @override
  Widget build(BuildContext context) {
    final target = widget.tapTarget ?? Size.square(IspaTheme.of(context).tapTarget);
    return FocusableActionDetector(
      enabled: _live && widget.canRequestFocus,
      focusNode: widget.focusNode,
      autofocus: widget.autofocus,
      mouseCursor: _live ? SystemMouseCursors.click : MouseCursor.defer,
      includeFocusSemantics: !widget.excludeFromSemantics,
      onShowHoverHighlight: (on) => _set(() => _hovered = on),
      onShowFocusHighlight: (on) => _set(() => _focused = on),
      shortcuts: const {
        SingleActivator(LogicalKeyboardKey.enter): ActivateIntent(),
        SingleActivator(LogicalKeyboardKey.numpadEnter): ActivateIntent(),
        SingleActivator(LogicalKeyboardKey.space): ActivateIntent(),
      },
      actions: {ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) => _press())},
      child: Builder(
        builder: (context) => GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: widget.excludeFromSemantics,
          onTap: _live && widget.onPressed != null
              ? () {
                  if (widget.focusOnTap) Focus.of(context).requestFocus();
                  _press();
                }
              : null,
          onTapDown: _live ? (_) => _set(() => _pressed = true) : null,
          onTapUp: _live ? (_) => _set(() => _pressed = false) : null,
          onTapCancel: _live ? () => _set(() => _pressed = false) : null,
          onLongPress: _live ? widget.onLongPress : null,
          child: IspaTapTarget(
            minSize: target,
            child: widget.builder(context, IspaPressState(hovered: _hovered, pressed: _pressed, focused: _focused, enabled: _live)),
          ),
        ),
      ),
    );
  }
}

/// Makes a small drawing at least [minSize] large for the layout and for the finger. The child stays in the middle, and a press beside it
/// goes to the nearest point of the child.
class IspaTapTarget extends SingleChildRenderObjectWidget {
  const IspaTapTarget({super.key, required this.minSize, super.child});

  final Size minSize;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderTapTarget(minSize);

  @override
  void updateRenderObject(BuildContext context, covariant RenderObject renderObject) =>
      (renderObject as _RenderTapTarget).minSize = minSize;
}

class _RenderTapTarget extends RenderShiftedBox {
  _RenderTapTarget(this._minSize) : super(null);

  Size _minSize;
  set minSize(Size value) {
    if (value == _minSize) return;
    _minSize = value;
    markNeedsLayout();
  }

  @override
  double computeMinIntrinsicWidth(double height) => math.max(super.computeMinIntrinsicWidth(height), _minSize.width);
  @override
  double computeMaxIntrinsicWidth(double height) => math.max(super.computeMaxIntrinsicWidth(height), _minSize.width);
  @override
  double computeMinIntrinsicHeight(double width) => math.max(super.computeMinIntrinsicHeight(width), _minSize.height);
  @override
  double computeMaxIntrinsicHeight(double width) => math.max(super.computeMaxIntrinsicHeight(width), _minSize.height);

  // What the page asks for as a minimum (a stretched column, a wide button) goes to the child, so that the drawing fills it.
  Size _layout(BoxConstraints constraints, ChildLayouter layoutChild) {
    if (child == null) return constraints.constrain(_minSize);
    final size = layoutChild(child!, constraints);
    return constraints.constrain(Size(math.max(size.width, _minSize.width), math.max(size.height, _minSize.height)));
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) => _layout(constraints, ChildLayoutHelper.dryLayoutChild);

  @override
  double? computeDryBaseline(BoxConstraints constraints, TextBaseline baseline) {
    final result = child?.getDryBaseline(constraints, baseline);
    if (result == null) return null;
    return result + (getDryLayout(constraints).height - child!.getDryLayout(constraints).height) / 2;
  }

  @override
  void performLayout() {
    size = _layout(constraints, ChildLayoutHelper.layoutChild);
    if (child != null) (child!.parentData! as BoxParentData).offset = Alignment.center.alongOffset(size - child!.size as Offset);
  }

  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    if (!size.contains(position)) return false;
    if (super.hitTest(result, position: position)) return true;
    if (child == null || child!.size.isEmpty) return false;
    final at = (child!.parentData! as BoxParentData).offset;
    final inside = Offset(
      (position.dx - at.dx).clamp(0.0, math.max(0.0, child!.size.width - 0.01)),
      (position.dy - at.dy).clamp(0.0, math.max(0.0, child!.size.height - 0.01)),
    );
    return result.addWithRawTransform(
      transform: MatrixUtils.forceToPoint(inside),
      position: inside,
      hitTest: (result, _) => child!.hitTest(result, position: inside),
    );
  }
}

/// The outline of a control that has the focus of a keyboard: two pixels, two pixels away, over the page and without a place in the layout.
class IspaFocusRing extends StatelessWidget {
  const IspaFocusRing({super.key, required this.visible, required this.radius, this.gap = 2, required this.child});

  final bool visible;
  final double radius;
  final double gap;
  final Widget child;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(foregroundPainter: visible ? _RingPainter(IspaTheme.of(context).colors.focus, radius, gap) : null, child: child);
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.color, this.radius, this.gap);

  final Color color;
  final double radius;
  final double gap;

  @override
  void paint(Canvas canvas, Size size) => canvas.drawRRect(
    RRect.fromRectAndRadius((Offset.zero & size).inflate(gap + 1), Radius.circular(radius + gap + 1)),
    Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..color = color,
  );

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color || old.radius != radius || old.gap != gap;
}

/// A round or square button with an icon alone: close, clear, back. It is drawn [size] large and has the touch target of the theme.
class IspaIconButton extends StatelessWidget {
  const IspaIconButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
    this.size = 32,
    this.iconSize = 20,
    this.color,
    this.tapTarget,
    this.canRequestFocus = true,
    this.toggled,
  });

  final Widget icon;

  /// What a screen reader says.
  final String label;

  /// On or off, for a button that switches something. It belongs here: around the button it would reach whatever holds the button.
  final bool? toggled;
  final VoidCallback? onPressed;
  final double size;
  final double iconSize;
  final Color? color;
  final Size? tapTarget;
  final bool canRequestFocus;

  @override
  Widget build(BuildContext context) {
    final colors = IspaTheme.of(context).colors;
    final ink = color ?? colors.inkMuted;
    return Semantics(
      container: true,
      button: true,
      toggled: toggled,
      enabled: onPressed != null,
      label: label,
      child: IspaPressable(
        onPressed: onPressed,
        enabled: onPressed != null,
        tapTarget: tapTarget,
        canRequestFocus: canRequestFocus,
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: size / 2,
          gap: 0,
          child: AnimatedContainer(
            duration: IspaTheme.durationOf(context, (m) => m.fast),
            width: size,
            height: size,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: ink.withValues(alpha: state.active ? 0.12 : 0),
              shape: BoxShape.circle,
            ),
            child: IconTheme(
              data: IconThemeData(size: iconSize, color: state.enabled ? ink : colors.inkFaint),
              child: icon,
            ),
          ),
        ),
      ),
    );
  }
}
