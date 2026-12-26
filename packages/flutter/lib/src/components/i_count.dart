import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../core/text.dart';
import '../theme/theme.dart';

/// [countup] runs through the numbers in between, [odometer] slides each digit to its new one.
enum ICountMode { countup, odometer }

/// The duration tokens.
enum ICountDuration { instant, fast, base, slow, slower, slowest }

/// A formatted number that moves to a new value. A screen reader only ever gets the final value.
///
/// Contract: packages/contracts/components/count.md
class ICount extends StatefulWidget {
  const ICount({
    super.key,
    required this.value,
    this.mode = ICountMode.countup,
    this.precision,
    this.format,
    this.placeholder = '—',
    this.duration = ICountDuration.base,
    this.locale,
    this.style,
    this.semanticLabel,
    this.builder,
  });

  /// Null or not finite shows the [placeholder].
  final num? value;
  final ICountMode mode;

  /// The number of decimals. Null keeps those the value has, three at most.
  final int? precision;

  /// The text of a number, in place of the locale format with [precision].
  final String Function(num n)? format;
  final String placeholder;
  final ICountDuration duration;
  final String? locale;
  final TextStyle? style;

  /// What a screen reader says instead of the final value.
  final String? semanticLabel;

  /// Draws the text of the moment in a way of its own. Not used by [ICountMode.odometer].
  final Widget Function(BuildContext context, String text)? builder;

  @override
  State<ICount> createState() => _ICountState();
}

num? _finite(num? n) => n != null && n.isFinite ? n : null;

int _decimals(num n) {
  final text = n.toStringAsFixed(3).replaceFirst(RegExp(r'0+$'), '');
  return text.length - text.indexOf('.') - 1;
}

class _ICountState extends State<ICount> with SingleTickerProviderStateMixin {
  late final AnimationController _run;
  num? _from;
  int _steps = 0;

  num? get _shown {
    final to = _finite(widget.value);
    final from = _from;
    if (to == null || from == null || _run.value >= 1) return to;
    final t = Curves.easeOutCubic.transform(_run.value);
    return fixNumber(from + (to - from) * t, _steps);
  }

  Duration _length(BuildContext context) => IspaTheme.durationOf(
    context,
    (m) => switch (widget.duration) {
      ICountDuration.instant => m.instant,
      ICountDuration.fast => m.fast,
      ICountDuration.base => m.base,
      ICountDuration.slow => m.slow,
      ICountDuration.slower => m.slower,
      ICountDuration.slowest => m.slowest,
    },
  );

  @override
  void initState() {
    super.initState();
    _run = AnimationController(vsync: this, value: 1);
    _from = _finite(widget.value);
  }

  @override
  void didUpdateWidget(ICount old) {
    super.didUpdateWidget(old);
    final to = _finite(widget.value);
    final before = _finite(old.value);
    if (to == before) return;
    final length = _length(context);
    // A change during a run starts from the number on screen.
    final from = before == null || _run.value >= 1 || _from == null
        ? before
        : _from! + (before - _from!) * Curves.easeOutCubic.transform(_run.value);
    if (to == null || from == null || length == Duration.zero || widget.mode == ICountMode.odometer) {
      _from = to;
      _run.value = 1;
      return;
    }
    _from = from;
    _steps = math.max(_decimals(before!), _decimals(to));
    _run
      ..duration = length
      ..forward(from: 0);
  }

  @override
  void dispose() {
    _run.dispose();
    super.dispose();
  }

  String _text(BuildContext context, num? n) {
    if (n == null) return widget.placeholder;
    return widget.format?.call(n) ??
        formatNumber(
          n,
          locale: widget.locale ?? IspaTheme.localeOf(context),
          minimumFractionDigits: widget.precision,
          maximumFractionDigits: widget.precision,
        );
  }

  @override
  Widget build(BuildContext context) {
    final to = _finite(widget.value);
    final finalText = _text(context, to);
    final odometer = widget.mode == ICountMode.odometer && to != null;
    return Semantics(
      label: widget.semanticLabel ?? finalText,
      child: ExcludeSemantics(
        child: odometer
            ? _Odometer(finalText, widget.style, _length(context), IspaTheme.of(context).motion.smoothCurve)
            : AnimatedBuilder(
                animation: _run,
                builder: (context, _) {
                  final text = _text(context, _shown);
                  return widget.builder?.call(context, text) ?? Text(text, style: widget.style);
                },
              ),
      ),
    );
  }
}

class _Odometer extends StatelessWidget {
  const _Odometer(this.text, this.style, this.duration, this.curve);

  final String text;
  final TextStyle? style;
  final Duration duration;
  final Curve curve;

  @override
  Widget build(BuildContext context) {
    final columns = odometerDigits(text);
    final look = const TextStyle(fontFeatures: [FontFeature.tabularFigures()]).merge(style);
    Widget digit(int n) => Text('$n', style: look);
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        textDirection: TextDirection.ltr,
        children: [
          for (final (i, column) in columns.indexed)
            if (column.digit == null)
              Text(column.char, key: ValueKey(columns.length - i), style: look)
            else
              // Keyed from the right, so the units column stays the units column when the number grows.
              TweenAnimationBuilder<double>(
                key: ValueKey(columns.length - i),
                tween: Tween(end: column.digit!.toDouble()),
                duration: duration,
                curve: curve,
                builder: (context, at, _) {
                  final low = at.floor();
                  return ClipRect(
                    child: Stack(
                      children: [
                        Visibility.maintain(visible: false, child: digit(0)),
                        FractionalTranslation(translation: Offset(0, low - at), child: digit(low)),
                        if (at > low) FractionalTranslation(translation: Offset(0, low + 1 - at), child: digit(low + 1)),
                      ],
                    ),
                  );
                },
              ),
        ],
      ),
    );
  }
}
