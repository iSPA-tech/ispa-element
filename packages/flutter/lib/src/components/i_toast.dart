import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/toast_queue.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

export '../core/toast_queue.dart' show ToastAction, ToastVariant;

/// Which edge of the screen the toasts stand at.
enum IToastPosition { bottom, top }

/// Raises short messages that leave by themselves. It needs one [IToaster] above the pages:
/// `builder: (context, navigator) => IToaster(child: navigator!)`.
///
/// Contract: packages/contracts/components/toast.md
abstract final class IToast {
  /// The messages of the [IToaster] above [context]. It can be kept and used after the page is gone.
  static IToastController of(BuildContext context) {
    final scope = context.getInheritedWidgetOfExactType<_ToastScope>();
    assert(scope != null, 'IToast.of needs an IToaster above this context.');
    return scope!.controller;
  }
}

/// The calls of [IToast]. A duration is in seconds, and 0 keeps the message until it is closed.
class IToastController {
  IToastController._(this._queue);

  final ToastQueue<String> _queue;

  /// Shows a message and gives its id. A [key] that is on screen already replaces that message in its place.
  String show(
    String content, {
    ToastVariant variant = ToastVariant.info,
    num duration = 3,
    ToastAction? action,
    String? key,
    VoidCallback? onClose,
  }) => _queue.push(ToastInput(content: content, variant: variant, duration: duration, action: action, key: key, onClose: onClose));

  String success(String content, {num duration = 3, ToastAction? action, String? key, VoidCallback? onClose}) =>
      show(content, variant: ToastVariant.success, duration: duration, action: action, key: key, onClose: onClose);

  String error(String content, {num duration = 3, ToastAction? action, String? key, VoidCallback? onClose}) =>
      show(content, variant: ToastVariant.danger, duration: duration, action: action, key: key, onClose: onClose);

  String warning(String content, {num duration = 3, ToastAction? action, String? key, VoidCallback? onClose}) =>
      show(content, variant: ToastVariant.warning, duration: duration, action: action, key: key, onClose: onClose);

  String info(String content, {num duration = 3, ToastAction? action, String? key, VoidCallback? onClose}) =>
      show(content, duration: duration, action: action, key: key, onClose: onClose);

  String loading(String content, {num duration = 3, String? key, VoidCallback? onClose}) =>
      show(content, variant: ToastVariant.loading, duration: duration, key: key, onClose: onClose);

  /// Changes the message with this id.
  void update(String id, String content, {ToastVariant variant = ToastVariant.info, num duration = 3, ToastAction? action}) =>
      show(content, variant: variant, duration: duration, action: action, key: id);

  /// Shows [loading] while [future] runs and then what came of it. It gives the value or the error of [future].
  Future<T> promise<T>(
    Future<T> future, {
    required String loading,
    required String Function(T value) success,
    required String Function(Object error) error,
  }) async {
    final id = this.loading(loading, duration: 0);
    try {
      final value = await future;
      update(id, success(value), variant: ToastVariant.success);
      return value;
    } catch (problem) {
      update(id, error(problem), variant: ToastVariant.danger);
      rethrow;
    }
  }

  /// Closes the message with this id or key, or every message.
  void close([String? id]) => id == null ? _queue.clear() : _queue.dismiss(id);
}

class _ToastScope extends InheritedWidget {
  const _ToastScope({required this.controller, required super.child});

  final IToastController controller;

  @override
  bool updateShouldNotify(_ToastScope old) => old.controller != controller;
}

/// Draws the messages of [IToast] over [child], at most five.
class IToaster extends StatefulWidget {
  const IToaster({super.key, this.position = IToastPosition.bottom, this.insets = EdgeInsets.zero, required this.child});

  final IToastPosition position;

  /// Kept free inside the safe area, such as the height of a tab bar that the messages must not cover.
  final EdgeInsets insets;
  final Widget child;

  @override
  State<IToaster> createState() => _IToasterState();
}

class _IToasterState extends State<IToaster> {
  final _queue = ToastQueue<String>();
  late final _controller = IToastController._(_queue);
  late final VoidCallback _unsubscribe;

  /// What is drawn: the queue, and what is still fading out of it.
  List<Toast<String>> _shown = [];
  Set<String> _live = {};
  final _said = <String, int>{};

  @override
  void initState() {
    super.initState();
    _unsubscribe = _queue.subscribe(_changed);
  }

  void _changed(List<Toast<String>> list) {
    final now = {for (final toast in list) toast.id: toast};
    final before = {for (final toast in _shown) toast.id};
    void apply() {
      _live = now.keys.toSet();
      _shown = [
        for (final toast in _shown) now[toast.id] ?? toast,
        for (final toast in list)
          if (!before.contains(toast.id)) toast,
      ];
    }

    mounted ? setState(apply) : apply();
    _said.removeWhere((id, _) => !now.containsKey(id));
    for (final toast in list) {
      if (_said[toast.id] == toast.push) continue;
      _said[toast.id] = toast.push;
      // Where the system reads announcements. Elsewhere the message itself is a live region.
      if (mounted && MediaQuery.supportsAnnounceOf(context)) {
        unawaited(
          SemanticsService.sendAnnouncement(
            View.of(context),
            toast.content,
            Directionality.of(context),
            assertiveness: toast.variant == ToastVariant.danger ? Assertiveness.assertive : Assertiveness.polite,
          ),
        );
      }
    }
  }

  @override
  void dispose() {
    _unsubscribe();
    // Stops the timers: nothing is left to close.
    for (final toast in _shown) {
      _queue.pause(toast.id);
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final top = widget.position == IToastPosition.top;
    final announces = MediaQuery.supportsAnnounceOf(context);
    // An open keyboard lies over the bar at the bottom, so the two are not added up.
    final keyboard = MediaQuery.viewInsetsOf(context).bottom;
    final bottom = math.max(keyboard, MediaQuery.viewPaddingOf(context).bottom + widget.insets.bottom);
    return _ToastScope(
      controller: _controller,
      child: Stack(
        // The app keeps the size it would have without the toaster.
        fit: StackFit.passthrough,
        children: [
          widget.child,
          if (_shown.isNotEmpty)
            Positioned.fill(
              child: AnimatedPadding(
                duration: IspaTheme.durationOf(context, (m) => m.fast),
                padding: (ispaSafeInsets(context) + widget.insets).copyWith(bottom: bottom),
                child: Align(
                  alignment: top ? Alignment.topCenter : Alignment.bottomCenter,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 408),
                    child: DefaultTextStyle(
                      style: theme.text(15, height: 1.45),
                      // Only taller than the screen does it scroll; a swipe belongs to the message otherwise.
                      child: SingleChildScrollView(
                        reverse: !top,
                        physics: const ClampingScrollPhysics(),
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          spacing: 8,
                          children: [
                            for (final toast in _shown)
                              _ToastCard(
                                key: ValueKey(toast.id),
                                toast: toast,
                                queue: _queue,
                                top: top,
                                liveRegion: !announces,
                                leaving: !_live.contains(toast.id),
                                onGone: () => setState(
                                  () => _shown = [
                                    for (final other in _shown)
                                      if (other.id != toast.id) other,
                                  ],
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ToastCard extends StatefulWidget {
  const _ToastCard({
    super.key,
    required this.toast,
    required this.queue,
    required this.top,
    required this.liveRegion,
    required this.leaving,
    required this.onGone,
  });

  final Toast<String> toast;
  final ToastQueue<String> queue;
  final bool top;
  final bool liveRegion;
  final bool leaving;
  final VoidCallback onGone;

  @override
  State<_ToastCard> createState() => _ToastCardState();
}

class _ToastCardState extends State<_ToastCard> with SingleTickerProviderStateMixin {
  late final _movement = AnimationController(vsync: this);
  Offset _drag = Offset.zero;

  String get _id => widget.toast.id;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _movement
      ..duration = IspaTheme.durationOf(context, (m) => m.slow)
      ..reverseDuration = IspaTheme.durationOf(context, (m) => m.fast);
    if (!_movement.isDismissed) return;
    // Pushed out of the queue before it was ever drawn: it goes without a movement.
    widget.leaving ? WidgetsBinding.instance.addPostFrameCallback((_) => _gone()) : _movement.forward();
  }

  @override
  void didUpdateWidget(_ToastCard old) {
    super.didUpdateWidget(old);
    if (old.leaving == widget.leaving) return;
    if (widget.leaving) {
      _movement.reverse().whenComplete(_gone);
    } else {
      _movement.forward();
    }
  }

  void _gone() {
    if (mounted && widget.leaving) widget.onGone();
  }

  @override
  void dispose() {
    _movement.dispose();
    super.dispose();
  }

  void _drop(DragEndDetails details) {
    final away = widget.top ? -1 : 1;
    if (_drag.dx.abs() > 80 || _drag.dy * away > 40 || details.velocity.pixelsPerSecond.distance > 700) {
      widget.queue.dismiss(_id);
    } else {
      setState(() => _drag = Offset.zero);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final toast = widget.toast;
    final icon = switch (toast.variant) {
      ToastVariant.loading => IspaRing(size: 20, color: colors.inkMuted),
      ToastVariant.info => IIcon(IspaIcons.status('info'), color: colors.infoInk),
      ToastVariant.success => IIcon(IspaIcons.status('success'), color: colors.successInk),
      ToastVariant.warning => IIcon(IspaIcons.status('warning'), color: colors.warningInk),
      ToastVariant.danger => IIcon(IspaIcons.status('danger'), color: colors.dangerInk),
    };
    final card = DecoratedBox(
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(theme.cardRadius),
        border: Border.all(color: colors.border),
        boxShadow: theme.shadow,
      ),
      child: Padding(
        padding: const EdgeInsetsDirectional.only(start: 14, end: 4),
        child: Row(
          spacing: 10,
          children: [
            icon,
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 8,
                  children: [
                    // Android reads a live region again only when it is new or has another text.
                    Semantics(key: ValueKey(toast.push), container: true, liveRegion: widget.liveRegion, child: Text(toast.content)),
                    if (toast.action case final action?)
                      IButton(
                        variant: IButtonVariant.link,
                        size: IspaSize.sm,
                        onPressed: () {
                          action.onPressed?.call();
                          widget.queue.dismiss(_id);
                        },
                        child: Text(action.label),
                      ),
                  ],
                ),
              ),
            ),
            IspaIconButton(
              icon: const IIcon(IspaIcons.close),
              label: IspaTheme.textsOf(context)('ispa.toast.dismiss', 'Dismiss'),
              iconSize: 18,
              onPressed: () => widget.queue.dismiss(_id),
            ),
          ],
        ),
      ),
    );
    final curved = CurvedAnimation(parent: _movement, curve: theme.motion.smoothCurve, reverseCurve: theme.motion.standardCurve);
    return IgnorePointer(
      ignoring: widget.leaving,
      child: FadeTransition(
        opacity: curved,
        child: SlideTransition(
          position: Tween(begin: Offset(0, widget.top ? -0.5 : 0.5), end: Offset.zero).animate(curved),
          child: Transform.translate(
            offset: _drag,
            child: CallbackShortcuts(
              bindings: {const SingleActivator(LogicalKeyboardKey.escape): () => widget.queue.dismiss(_id)},
              child: Focus(
                canRequestFocus: false,
                skipTraversal: true,
                onFocusChange: (on) => on ? widget.queue.pause(_id, ToastHold.focus) : widget.queue.resume(_id, ToastHold.focus),
                child: MouseRegion(
                  onEnter: (_) => widget.queue.pause(_id),
                  onExit: (_) => widget.queue.resume(_id),
                  // The timer waits while a finger is on the message.
                  child: Listener(
                    onPointerDown: (_) => widget.queue.pause(_id),
                    onPointerUp: (event) {
                      if (event.kind != PointerDeviceKind.mouse) widget.queue.resume(_id);
                    },
                    onPointerCancel: (_) => widget.queue.resume(_id),
                    child: GestureDetector(
                      excludeFromSemantics: true,
                      onPanUpdate: (d) => setState(() => _drag += d.delta),
                      onPanEnd: _drop,
                      onPanCancel: () => setState(() => _drag = Offset.zero),
                      child: card,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
