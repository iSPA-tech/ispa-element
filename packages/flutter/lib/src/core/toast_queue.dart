// The toast queue: order, replacement by key, a size limit and the timers.
import 'dart:async';
import 'dart:math' as math;

/// The kinds of toast.
enum ToastVariant { info, success, warning, danger, loading }

/// What keeps a toast on screen: the pointer over it or the focus inside it.
enum ToastHold { pointer, focus }

/// A text button on a toast.
class ToastAction {
  /// A button with a [label].
  const ToastAction({required this.label, this.onPressed});

  /// The text of the button.
  final String label;

  /// Runs on a press. The toast then leaves.
  final void Function()? onPressed;
}

/// Seconds a toast with an action stays at least, so there is time to reach the button. A sticky toast (0) stays sticky.
const int toastActionMinSeconds = 10;

/// A toast to push.
class ToastInput<C> {
  /// [duration] is in seconds; 0 stays until dismissed.
  const ToastInput({required this.content, required this.variant, required this.duration, this.action, this.key, this.onClose});

  /// What it shows.
  final C content;

  /// Its kind.
  final ToastVariant variant;

  /// Seconds on screen.
  final num duration;

  /// The button before the dismiss button.
  final ToastAction? action;

  /// Pushing a key that is already in the queue replaces that toast in place.
  final String? key;

  /// Called once when the toast leaves; not when it is replaced by key.
  final void Function()? onClose;
}

/// A toast in the queue.
class Toast<C> extends ToastInput<C> {
  Toast._(ToastInput<C> input, {required this.id, required super.duration, required this.paused, required this.push})
    : super(content: input.content, variant: input.variant, action: input.action, key: input.key, onClose: input.onClose);

  /// Identifies it; the key when there is one.
  final String id;

  /// Its timer is held.
  final bool paused;

  /// Which push it came with. The same text under the same key is news again, and this says so.
  final int push;

  Toast<C> _withPaused(bool value) => Toast._(this, id: id, duration: duration, paused: value, push: push);
}

class _Clock {
  _Clock(this.left);
  Timer? timer;
  DateTime? startedAt;
  Duration left;
}

/// The queue. Timers run only while something is subscribed, so a toast raised before the host is mounted waits for it.
class ToastQueue<C> {
  /// At most [max] toasts; [now] is the clock the time left is measured with.
  ToastQueue({this.max = 5, this._now = DateTime.now});

  /// The size limit.
  final int max;
  final DateTime Function() _now;
  List<Toast<C>> _list = [];
  int _serial = 0;
  int _pushes = 0;
  final Set<void Function(List<Toast<C>> list)> _subscribers = {};
  final Map<String, _Clock> _clocks = {};
  // Kept when a toast is replaced by key, because the pointer or the focus is still there.
  final Map<String, Set<ToastHold>> _holds = {};

  void _notify() {
    // A copy, because a listener may unsubscribe while it is called.
    for (final fn in _subscribers.toList()) {
      if (_subscribers.contains(fn)) fn(List.of(_list));
    }
  }

  Toast<C>? _find(String id) {
    for (final toast in _list) {
      if (toast.id == id) return toast;
    }
    return null;
  }

  void _stop(String id) {
    final clock = _clocks[id];
    if (clock == null || clock.timer == null) return;
    clock.timer!.cancel();
    clock.timer = null;
    final left = clock.left - _now().difference(clock.startedAt!);
    clock.left = left.isNegative ? Duration.zero : left;
  }

  void _start(String id) {
    final clock = _clocks[id];
    final toast = _find(id);
    // Sticky, endless, paused, already running, or nobody is looking yet.
    if (clock == null || toast == null || clock.timer != null || toast.paused || _subscribers.isEmpty) return;
    if (toast.duration <= 0 || !toast.duration.isFinite) return;
    clock.startedAt = _now();
    clock.timer = Timer(clock.left, () => dismiss(id));
  }

  void _forget(String id) => _clocks.remove(id)?.timer?.cancel();

  /// Add a toast, or replace the one with the same key. Returns its id.
  String push(ToastInput<C> input) {
    final id = input.key ?? 'toast-${++_serial}';
    final duration = input.action != null && input.duration > 0 ? math.max(input.duration, toastActionMinSeconds) : input.duration;
    final toast = Toast<C>._(input, id: id, duration: duration, paused: _holds[id]?.isNotEmpty ?? false, push: ++_pushes);
    _forget(id);
    _clocks[id] = _Clock(Duration(microseconds: duration.isFinite ? (duration * 1000000).round() : 0));
    final at = _list.indexWhere((t) => t.id == id);
    _list = at >= 0 ? ([..._list]..[at] = toast) : [..._list, toast];
    // Over the limit: the oldest go first.
    final pushedOut = <Toast<C>>[];
    while (_list.length > max) {
      _forget(_list.first.id);
      _holds.remove(_list.first.id);
      pushedOut.add(_list.first);
      _list = _list.sublist(1);
    }
    _start(id);
    _notify();
    for (final old in pushedOut) {
      old.onClose?.call();
    }
    return id;
  }

  /// Remove one toast.
  void dismiss(String id) {
    final toast = _find(id);
    if (toast == null) return;
    _forget(id);
    _holds.remove(id);
    _list = _list.where((t) => t.id != id).toList();
    _notify();
    toast.onClose?.call();
  }

  /// Remove every toast.
  void clear() {
    final closed = _list;
    for (final toast in _list) {
      _forget(toast.id);
    }
    _list = [];
    _holds.clear();
    _notify();
    for (final toast in closed) {
      toast.onClose?.call();
    }
  }

  void _hold(String id, ToastHold reason, bool on) {
    final toast = _find(id);
    if (toast == null) return;
    final reasons = _holds.putIfAbsent(id, () => {});
    on ? reasons.add(reason) : reasons.remove(reason);
    final paused = reasons.isNotEmpty;
    if (toast.paused == paused) return;
    _list = [for (final t in _list) t.id == id ? t._withPaused(paused) : t];
    paused ? _stop(id) : _start(id);
    _notify();
  }

  /// Stop a toast's timer; the pointer and the focus hold it independently.
  void pause(String id, [ToastHold reason = ToastHold.pointer]) => _hold(id, reason, true);

  /// Drop one reason; with none left the timer goes on with the time that was left.
  void resume(String id, [ToastHold reason = ToastHold.pointer]) => _hold(id, reason, false);

  /// [fn] is called at once with the current list, then on every change. Returns the unsubscribe function.
  void Function() subscribe(void Function(List<Toast<C>> list) fn) {
    _subscribers.add(fn);
    fn(List.of(_list));
    // The first listener starts every timer that was waiting.
    for (final toast in _list) {
      _start(toast.id);
    }
    return () => _subscribers.remove(fn);
  }
}
