import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import 'icon.dart';
import 'pressable.dart';
import 'size.dart';

/// Where a panel comes from. [center] is a dialog.
enum IspaSide { center, bottom, top, left, right }

/// Opens [builder] over the page, with the theme and the texts of [context], and gives what it is closed with.
///
/// It closes with `Navigator.pop`, with the back gesture of the system, with a tap on the dark area and, when it comes from an edge, by
/// dragging it back there. With [dismissible] false only the first does. [label] is what a screen reader says when it opens.
Future<T?> showIspaPanel<T>(
  BuildContext context, {
  required WidgetBuilder builder,
  IspaSide side = IspaSide.bottom,
  bool dismissible = true,
  String? label,
}) {
  final navigator = Navigator.of(context, rootNavigator: true);
  return navigator.push(
    IspaPanelRoute<T>(
      builder: builder,
      side: side,
      dismissible: dismissible,
      label: label,
      closeLabel: IspaTheme.textsOf(context)('ispa.native.close', 'Close'),
      themes: InheritedTheme.capture(from: context, to: navigator.context),
      theme: IspaTheme.of(context),
      reducedMotion: IspaTheme.reducedMotionOf(context),
    ),
  );
}

/// The route of [showIspaPanel].
class IspaPanelRoute<T> extends PopupRoute<T> {
  IspaPanelRoute({
    required this.builder,
    required this.side,
    required this.dismissible,
    required this.label,
    required this.closeLabel,
    required this.themes,
    required this.theme,
    required this.reducedMotion,
  });

  final WidgetBuilder builder;
  final IspaSide side;
  final bool dismissible;
  final String? label;
  final String closeLabel;
  final CapturedThemes themes;
  final IspaThemeData theme;
  final bool reducedMotion;

  bool _dragged = false;

  @override
  Color get barrierColor => theme.scrim;
  @override
  bool get barrierDismissible => dismissible;
  @override
  String get barrierLabel => closeLabel;
  @override
  Duration get transitionDuration => reducedMotion ? Duration.zero : (side == IspaSide.center ? theme.motion.base : theme.motion.slow);
  @override
  Duration get reverseTransitionDuration => reducedMotion ? Duration.zero : theme.motion.base;

  Axis get _axis => side == IspaSide.left || side == IspaSide.right ? Axis.horizontal : Axis.vertical;
  double get _sign => side == IspaSide.bottom || side == IspaSide.right ? 1 : -1;

  void _drag(DragUpdateDetails details, Size size) {
    _dragged = true;
    final extent = _axis == Axis.vertical ? size.height : size.width;
    controller!.value -= details.primaryDelta! * _sign / extent;
  }

  void _drop(DragEndDetails details, Size size) {
    final extent = _axis == Axis.vertical ? size.height : size.width;
    final speed = details.primaryVelocity! * _sign / extent;
    if (speed > 1.2 || (speed > -1.2 && controller!.value < 0.6)) {
      navigator?.pop();
    } else {
      controller!.forward().whenComplete(() => _dragged = false);
    }
  }

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) {
    final panel = themes.wrap(
      Builder(
        builder: (context) => DefaultTextStyle(
          style: theme.text(16, height: 1.5),
          child: IconTheme(
            data: IconThemeData(color: theme.colors.ink, size: 20),
            child: Semantics(scopesRoute: true, namesRoute: label != null, explicitChildNodes: true, label: label, child: builder(context)),
          ),
        ),
      ),
    );
    return PopScope(canPop: dismissible, child: panel);
  }

  @override
  Widget buildTransitions(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
    if (side == IspaSide.center) {
      final curved = CurvedAnimation(parent: animation, curve: theme.motion.smoothCurve, reverseCurve: Curves.easeIn);
      return FadeTransition(
        opacity: curved,
        child: ScaleTransition(scale: Tween(begin: 0.96, end: 1.0).animate(curved), child: child),
      );
    }
    // A finger moves it one to one; only its own movement has a curve.
    final Animation<double> way = _dragged
        ? animation
        : CurvedAnimation(parent: animation, curve: theme.motion.smoothCurve, reverseCurve: theme.motion.smoothCurve.flipped);
    final from = switch (side) {
      IspaSide.bottom => const Offset(0, 1),
      IspaSide.top => const Offset(0, -1),
      IspaSide.left => const Offset(-1, 0),
      _ => const Offset(1, 0),
    };
    final alignment = switch (side) {
      IspaSide.bottom => Alignment.bottomCenter,
      IspaSide.top => Alignment.topCenter,
      IspaSide.left => Alignment.centerLeft,
      _ => Alignment.centerRight,
    };
    final sliding = SlideTransition(
      position: Tween(begin: from, end: Offset.zero).animate(way),
      child: child,
    );
    return Align(
      alignment: alignment,
      child: !dismissible
          ? sliding
          : Builder(
              builder: (inner) {
                Size size() => (inner.findRenderObject()! as RenderBox).size;
                // A list inside takes a drag that starts on it, so this one gets the header, the handle and content that does not scroll.
                return GestureDetector(
                  excludeFromSemantics: true,
                  onVerticalDragUpdate: _axis == Axis.vertical ? (d) => _drag(d, size()) : null,
                  onVerticalDragEnd: _axis == Axis.vertical ? (d) => _drop(d, size()) : null,
                  onHorizontalDragUpdate: _axis == Axis.horizontal ? (d) => _drag(d, size()) : null,
                  onHorizontalDragEnd: _axis == Axis.horizontal ? (d) => _drop(d, size()) : null,
                  child: sliding,
                );
              },
            ),
    );
  }
}

/// The surface of a sheet from the bottom: round corners at the top, a handle, a title with a close button, a body that scrolls and a footer
/// that stays. It keeps clear of the notch and of the keyboard.
class IspaSheet extends StatelessWidget {
  const IspaSheet({
    super.key,
    this.title,
    this.header,
    required this.child,
    this.footer,
    this.padding = const EdgeInsets.symmetric(horizontal: 20),
    this.scrolls = true,
    this.showClose = false,
    this.maxHeightFactor = 0.9,
  });

  final String? title;

  /// Under the title and above the body, where it stays: a search field.
  final Widget? header;
  final Widget child;
  final Widget? footer;
  final EdgeInsetsGeometry padding;

  /// False for a body that is a list and scrolls by itself. It gets the height that is left.
  final bool scrolls;
  final bool showClose;

  /// The most of the height of the screen.
  final double maxHeightFactor;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final safe = ispaSafeInsets(context);
    final screen = MediaQuery.sizeOf(context);
    final body = Padding(padding: padding, child: child);
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxWidth: ispaMaxSheetWidth,
        maxHeight: (screen.height - safe.top - 8).clamp(0, screen.height * maxHeightFactor),
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colors.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(theme.cardRadius + 4)),
          boxShadow: theme.shadow,
        ),
        child: SizedBox(
          width: double.infinity,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: const EdgeInsets.only(top: 8, bottom: 8),
                child: Container(
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(color: theme.colors.borderStrong, borderRadius: BorderRadius.circular(2)),
                ),
              ),
              if (title != null || showClose)
                Padding(
                  padding: EdgeInsetsDirectional.only(start: 20, end: showClose ? 8 : 20, bottom: showClose ? 0 : 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: Semantics(
                          header: true,
                          child: Text(title ?? '', style: theme.text(18, weight: FontWeight.w600, height: 1.35)),
                        ),
                      ),
                      if (showClose)
                        IspaIconButton(
                          icon: const IIcon(IspaIcons.close),
                          label: IspaTheme.textsOf(context)('ispa.native.close', 'Close'),
                          onPressed: () => Navigator.of(context).pop(),
                        ),
                    ],
                  ),
                ),
              if (header case final header?) Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 12), child: header),
              Flexible(child: scrolls ? SingleChildScrollView(child: body) : body),
              if (footer case final footer?) Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 0), child: footer),
              AnimatedPadding(
                duration: IspaTheme.durationOf(context, (m) => m.fast),
                padding: EdgeInsets.only(bottom: safe.bottom + 16),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Where a floating panel stands beside its control. It changes to the other side when there is no room.
enum IspaPlacement {
  top(Alignment.topCenter),
  topStart(Alignment.topLeft),
  topEnd(Alignment.topRight),
  bottom(Alignment.bottomCenter),
  bottomStart(Alignment.bottomLeft),
  bottomEnd(Alignment.bottomRight),
  left(Alignment.centerLeft),
  right(Alignment.centerRight);

  const IspaPlacement(this.alignment);

  /// The point of the control it starts from.
  final Alignment alignment;
}

/// Shows [panel] beside [child] while [open], over everything else, moved so that it stays on the screen. A tap elsewhere calls
/// [onDismiss].
class IspaAnchored extends StatefulWidget {
  const IspaAnchored({
    super.key,
    required this.open,
    required this.panel,
    this.placement = IspaPlacement.bottom,
    this.gap = 8,
    this.onDismiss,
    required this.child,
  });

  final bool open;
  final WidgetBuilder panel;
  final IspaPlacement placement;
  final double gap;
  final VoidCallback? onDismiss;
  final Widget child;

  @override
  State<IspaAnchored> createState() => _IspaAnchoredState();
}

class _IspaAnchoredState extends State<IspaAnchored> with SingleTickerProviderStateMixin {
  final _portal = OverlayPortalController();
  late final AnimationController _movement;

  @override
  void initState() {
    super.initState();
    _movement = AnimationController(vsync: this, value: widget.open ? 1 : 0);
    if (widget.open) _portal.show();
  }

  @override
  void didUpdateWidget(IspaAnchored old) {
    super.didUpdateWidget(old);
    if (old.open == widget.open) return;
    _movement.duration = IspaTheme.durationOf(context, (m) => m.fast);
    if (widget.open) {
      // The portal cannot change while the page builds, and [open] usually changes in a build.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !widget.open) return;
        _portal.show();
        _movement.forward();
      });
    } else {
      _movement.reverse().whenComplete(() {
        if (mounted && !widget.open) _portal.hide();
      });
    }
  }

  @override
  void dispose() {
    _movement.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TapRegion(
    groupId: this,
    onTapOutside: widget.open ? (_) => widget.onDismiss?.call() : null,
    child: OverlayPortal.overlayChildLayoutBuilder(
      controller: _portal,
      overlayChildBuilder: (context, info) {
        final theme = IspaTheme.of(context);
        final anchor = MatrixUtils.transformRect(info.childPaintTransform, Offset.zero & info.childSize);
        return CustomSingleChildLayout(
          delegate: _AnchorLayout(anchor, widget.placement, widget.gap, ispaSafeInsets(context)),
          child: TapRegion(
            groupId: this,
            child: FadeTransition(
              opacity: _movement,
              child: ScaleTransition(
                scale: Tween(begin: 0.96, end: 1.0).animate(CurvedAnimation(parent: _movement, curve: theme.motion.smoothCurve)),
                child: DefaultTextStyle(style: theme.text(14, height: 1.5), child: widget.panel(context)),
              ),
            ),
          ),
        );
      },
      child: widget.child,
    ),
  );
}

class _AnchorLayout extends SingleChildLayoutDelegate {
  const _AnchorLayout(this.anchor, this.placement, this.gap, this.safe);

  final Rect anchor;
  final IspaPlacement placement;
  final double gap;
  final EdgeInsets safe;
  static const _edge = 8.0;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) => BoxConstraints.loose(
    Size((constraints.maxWidth - safe.horizontal - 2 * _edge).clamp(0, 360), constraints.maxHeight - safe.vertical - 2 * _edge),
  );

  @override
  Offset getPositionForChild(Size size, Size child) {
    final room = Rect.fromLTRB(safe.left + _edge, safe.top + _edge, size.width - safe.right - _edge, size.height - safe.bottom - _edge);
    final at = placement.alignment;
    double keep(double value, double min, double max) => max < min ? min : value.clamp(min, max);
    if (at.y == 0) {
      final before = anchor.left - gap - child.width;
      final after = anchor.right + gap;
      final x = at.x < 0 ? (before >= room.left ? before : after) : (after + child.width <= room.right ? after : before);
      return Offset(
        keep(x, room.left, room.right - child.width),
        keep(anchor.center.dy - child.height / 2, room.top, room.bottom - child.height),
      );
    }
    final above = anchor.top - gap - child.height;
    final below = anchor.bottom + gap;
    final y = at.y < 0 ? (above >= room.top ? above : below) : (below + child.height <= room.bottom ? below : above);
    final x = at.x < 0 ? anchor.left : (at.x > 0 ? anchor.right - child.width : anchor.center.dx - child.width / 2);
    return Offset(keep(x, room.left, room.right - child.width), keep(y, room.top, room.bottom - child.height));
  }

  @override
  bool shouldRelayout(_AnchorLayout old) => old.anchor != anchor || old.placement != placement || old.gap != gap || old.safe != safe;
}
