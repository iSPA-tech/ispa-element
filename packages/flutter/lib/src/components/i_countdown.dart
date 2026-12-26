import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:intl/intl.dart';

import '../core/countdown.dart';
import '../theme/theme.dart';

export '../core/countdown.dart' show CountdownUnit;

/// [flip] draws each unit as a taller card with a hairline across the middle.
enum ICountdownLook { standard, flip }

/// The time left until a moment, ticking every second, with the date written below.
///
/// Contract: packages/contracts/components/countdown.md
class ICountdown extends StatefulWidget {
  const ICountdown({
    super.key,
    required this.to,
    this.units = CountdownUnit.values,
    this.label,
    this.showDate = true,
    this.look = ICountdownLook.standard,
    this.onFinish,
    this.locale,
    this.clock = DateTime.now,
  });

  final DateTime to;

  /// The boxes. The largest one listed takes the remainder.
  final List<CountdownUnit> units;

  /// What a screen reader calls it.
  final String? label;
  final bool showDate;
  final ICountdownLook look;

  /// Called once, when the time runs out while the countdown is shown.
  final VoidCallback? onFinish;
  final String? locale;

  /// Where the time of now comes from.
  final DateTime Function() clock;

  @override
  State<ICountdown> createState() => _ICountdownState();
}

class _ICountdownState extends State<ICountdown> with WidgetsBindingObserver {
  Timer? _timer;
  late ({bool done, Map<CountdownUnit, int> parts}) _now;
  bool _running = false;

  /// What a screen reader was last told, which changes at most once a minute.
  Map<CountdownUnit, int> _spoken = const {};
  DateTime? _spokenAt;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _update();
  }

  @override
  void didUpdateWidget(ICountdown old) {
    super.didUpdateWidget(old);
    if (old.to != widget.to) _running = false;
    _spokenAt = null;
    _update();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _tick();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  /// Reads the clock and arms the next tick. True when the time has just run out.
  bool _update() {
    _timer?.cancel();
    final now = widget.clock();
    _now = countdownParts(widget.to.millisecondsSinceEpoch, now.millisecondsSinceEpoch, widget.units);
    final finished = _now.done && _running;
    _running = !_now.done;
    if (_running) {
      final left = widget.to.millisecondsSinceEpoch - now.millisecondsSinceEpoch;
      _timer = Timer(Duration(milliseconds: left % 1000 + 1), _tick);
      final onlySeconds = _now.parts.keys.every((unit) => unit == CountdownUnit.seconds);
      if (!onlySeconds || _spokenAt == null || now.difference(_spokenAt!).inSeconds >= 60) {
        _spoken = _now.parts;
        _spokenAt = now;
      }
    }
    return finished;
  }

  void _tick() {
    final finished = _update();
    setState(() {});
    if (finished) widget.onFinish?.call();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    String unitName(CountdownUnit unit) => switch (unit) {
      CountdownUnit.days => texts('ispa.countdown.days', 'Days'),
      CountdownUnit.hours => texts('ispa.countdown.hours', 'Hours'),
      CountdownUnit.minutes => texts('ispa.countdown.minutes', 'Minutes'),
      CountdownUnit.seconds => texts('ispa.countdown.seconds', 'Seconds'),
    };
    final ended = texts('ispa.countdown.ended', 'Ended');
    final words = _now.done ? '' : countdownWords(_spoken, word: (unit, n) => '$n ${unitName(unit).toLowerCase()}');
    final flip = widget.look == ICountdownLook.flip;

    Widget box(MapEntry<CountdownUnit, int> part) => ConstrainedBox(
      constraints: const BoxConstraints(minWidth: 64),
      child: IntrinsicWidth(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 4,
          children: [
            Container(
              constraints: BoxConstraints(minHeight: flip ? 68 : 56),
              padding: const EdgeInsets.symmetric(horizontal: 8),
              decoration: BoxDecoration(
                color: colors.surfaceSunken,
                borderRadius: BorderRadius.circular(theme.radius),
                border: Border.all(color: colors.border),
              ),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  // Behind the digits, so that it does not strike them through.
                  if (flip)
                    Positioned(
                      left: -8,
                      right: -8,
                      child: SizedBox(height: 1, child: ColoredBox(color: colors.borderStrong)),
                    ),
                  Text(
                    '${part.value}'.padLeft(2, '0'),
                    style: theme.text(flip ? 34 : 26, weight: FontWeight.w600, tabular: true, height: 1.2),
                  ),
                ],
              ),
            ),
            Text(
              unitName(part.key),
              textAlign: TextAlign.center,
              style: theme.text(13, color: colors.inkMuted),
            ),
          ],
        ),
      ),
    );

    String date() {
      initializeDateFormatting('en_US');
      final asked = widget.locale ?? IspaTheme.localeOf(context);
      final known = Intl.verifiedLocale(asked, DateFormat.localeExists, onFailure: (_) => 'en_US');
      return DateFormat.yMMMd(known).add_jm().format(widget.to.toLocal());
    }

    return Semantics(
      container: true,
      label: widget.label ?? texts('ispa.countdown.label', 'Countdown'),
      value: _now.done ? ended : texts('ispa.countdown.left', '{time} left', {'time': words}),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          ExcludeSemantics(
            child: Stack(
              children: [
                Visibility(
                  visible: !_now.done,
                  maintainSize: true,
                  maintainAnimation: true,
                  maintainState: true,
                  child: Wrap(spacing: 8, runSpacing: 8, children: [for (final part in _now.parts.entries) box(part)]),
                ),
                if (_now.done)
                  Positioned.fill(
                    child: Align(
                      alignment: AlignmentDirectional.centerStart,
                      child: Text(ended, style: theme.text(18, weight: FontWeight.w600)),
                    ),
                  ),
              ],
            ),
          ),
          if (widget.showDate) Text(date(), style: theme.text(15, color: colors.inkMuted)),
        ],
      ),
    );
  }
}
