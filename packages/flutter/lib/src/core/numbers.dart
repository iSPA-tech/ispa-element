// Arithmetic of number fields, sliders and percent positions, matching the web core down to its rounding.
import 'dart:math' as math;

import 'package:intl/intl.dart';

/// The range of a number field and the decimals it keeps.
class NumberLimits {
  /// [precision] null keeps the decimals there are.
  const NumberLimits({this.min = double.negativeInfinity, this.max = double.infinity, this.precision});

  /// The smallest value.
  final num min;

  /// The largest value.
  final num max;

  /// Number of decimals kept.
  final int? precision;
}

// What JavaScript's Number() reads from a text; NaN for anything else.
double _number(String text) {
  var s = text.trim();
  if (s.isEmpty) return 0;
  if (RegExp(r'^0([xX][0-9a-fA-F]+|[bB][01]+|[oO][0-7]+)$').hasMatch(s)) {
    final radix = switch (s[1].toLowerCase()) {
      'x' => 16,
      'b' => 2,
      _ => 8,
    };
    return BigInt.parse(s.substring(2), radix: radix).toDouble();
  }
  if (!RegExp(r'^[+-]?(Infinity|(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?)$').hasMatch(s)) return double.nan;
  s = s.replaceFirst(RegExp(r'\.(?=$|[eE])'), '');
  return double.parse(s);
}

// A number as JavaScript prints it: 5 and not 5.0.
String _text(num n) {
  if (n == 0) return '0';
  final s = n.toString();
  return s.endsWith('.0') ? s.substring(0, s.length - 2) : s;
}

// Math.round: halves go up, also below zero. In doubles, because an int cannot hold 1e21.
double _jsRound(num x) {
  final floor = x.toDouble().floorToDouble();
  return x - floor >= 0.5 ? floor + 1 : floor;
}

// Move the decimal point through the text, which may already have an exponent (1e-7).
double _shift(num n, int by) {
  if (!n.isFinite) return double.nan;
  final parts = _text(n).split('e');
  return double.parse('${parts[0]}e${(parts.length > 1 ? int.parse(parts[1]) : 0) + by}');
}

// Without the binary noise of 0.1 + 0.2.
double _round(num n, int places) => _shift(_jsRound(_shift(n, places)), -places);

// toFixed, without the "-0.00" Dart writes for negative zero. Dart stops at 20 places.
String _fixed(num n, int places) => (n == 0 ? 0 : n).toStringAsFixed(places.clamp(0, 20));

/// The number of a value, or null when it is empty or not a finite number.
num? toNumberValue(Object? value) {
  if (value == null || value == '') return null;
  final n = value is num ? value : _number('$value');
  return n.isFinite ? n : null;
}

/// [n] rounded to [precision] decimals; null leaves it.
num fixNumber(num n, int? precision) => precision == null ? n : _round(n, precision);

/// The text of a number: fixed decimals with [precision], otherwise the shortest form. Always a dot.
String plainNumber(num n, int? precision) => precision == null ? _text(n) : _fixed(n, precision);

/// The number in a text, through [parser] when there is one; a lone minus sign or dot is not a number yet.
num? parseNumberText(String text, [Object Function(String text)? parser]) {
  var parsed = text;
  if (parser != null) {
    final result = parser(text);
    parsed = result is num ? _text(result) : '$result';
  }
  final cleaned = parsed.trim();
  if (const ['', '-', '.', '-.'].contains(cleaned)) return null;
  final n = _number(cleaned);
  return n.isFinite ? n : null;
}

/// The value while the person types. `report` false means the text is not to be reported yet; a null value is an emptied field.
({bool report, num? value}) typedNumber(String text, NumberLimits limits, [Object Function(String text)? parser]) {
  if (text.trim().isEmpty) return (report: true, value: null);
  final n = parseNumberText(text, parser);
  // Out of range while typing ("1" on the way to "15") is settled on leaving, not on each key.
  if (n == null || n < limits.min || n > limits.max) return (report: false, value: null);
  return (report: true, value: fixNumber(n, limits.precision));
}

/// The value when the field is left: clamped and rounded; an unreadable text goes back to [current].
num? settledNumber(String text, num? current, NumberLimits limits, [Object Function(String text)? parser]) {
  if (text.trim().isEmpty) return null;
  final typed = parseNumberText(text, parser);
  return typed == null ? current : fixNumber(math.min(limits.max, math.max(limits.min, typed)), limits.precision);
}

int _stepDecimals(num n) {
  final text = _text(n);
  final parts = text.split('e-');
  if (parts.length > 1) {
    final fraction = parts[0].split('.');
    return int.parse(parts[1]) + (fraction.length > 1 ? fraction[1].length : 0);
  }
  final fraction = text.split('.');
  return fraction.length > 1 ? fraction[1].length : 0;
}

/// One step up ([direction] 1) or down (-1), [factor] steps at once; [step] is a number or its text.
({num value, num offset}) stepNumber(num? current, int direction, Object step, num factor, NumberLimits limits) {
  final given = step is num ? step : _number('$step');
  final size = given == 0 || given.isNaN ? 1 : given;
  final offset = size * factor;
  final places = limits.precision ?? math.max(_stepDecimals(size), current == null ? 0 : _stepDecimals(current));
  // From empty the first step lands on the minimum when there is one, else one step from zero.
  final from = current ?? (limits.min.isFinite ? limits.min - direction * offset : 0);
  final next = math.min(limits.max, math.max(limits.min, _round(from + direction * offset, places)));
  return (value: fixNumber(next, limits.precision), offset: offset);
}

/// A position in 0..100; anything that is no number (or numeric text) gives [fallback].
num clampPercent(Object? value, [num fallback = 50]) {
  final num n = value is num ? value : (value is String && value.trim().isNotEmpty ? _number(value) : double.nan);
  if (!n.isFinite) return fallback;
  return math.min(100, math.max(0, n));
}

// Digits after the point, also for a number written with an exponent.
int _sliderDecimals(num n) {
  final parts = _text(n).split('e');
  final fraction = parts[0].split('.');
  final digits = fraction.length > 1 ? fraction[1].length : 0;
  return (digits - (parts.length > 1 ? int.parse(parts[1]) : 0)).clamp(0, 100);
}

/// [value] clamped to [min]..[max] and rounded to the nearest step from [min]; the maximum is always allowed.
num snapToStep(num value, num min, num max, num step) {
  if (!value.isFinite) return min;
  final clamped = math.min(max, math.max(min, value));
  if (!(step > 0)) return clamped;
  final places = math.max(_sliderDecimals(step), _sliderDecimals(min));
  final raw = min + _jsRound((clamped - min) / step) * step;
  final snapped = math.min(max, places > 20 ? raw : double.parse(_fixed(raw, places)));
  // A value nearer to the maximum than to a step snaps to the maximum.
  return (clamped - max).abs() < (clamped - snapped).abs() ? max : snapped;
}

/// Where [value] sits between [min] and [max], from 0 to 1.
num ratioOf(num value, num min, num max) => max > min ? math.min(1, math.max(0, (value - min) / (max - min))) : 0;

/// The value at a position [ratio] (0 to 1) along the rail.
num valueAtRatio(num ratio, num min, num max, num step) => snapToStep(min + math.min(1, math.max(0, ratio)) * (max - min), min, max, step);

/// The value a key (`ArrowRight`, `PageUp`, `Home`...) moves to, or null for any other key.
num? sliderKey(String key, num value, num min, num max, num step) {
  final big = math.max(step, (max - min) / 10);
  // The position in steps; the small number absorbs floating point noise on a value that is on a step.
  final num at = step > 0 ? (value - min) / step : 0;
  num onStep(double count) => snapToStep(min + count * step, min, max, step);
  return switch (key) {
    'ArrowRight' || 'ArrowUp' => onStep((at + 1e-6).floorToDouble() + 1),
    'ArrowLeft' || 'ArrowDown' => onStep((at - 1e-6).ceilToDouble() - 1),
    'PageUp' => snapToStep(value + big, min, max, step),
    'PageDown' => snapToStep(value - big, min, max, step),
    'Home' => min,
    'End' => max,
    _ => null,
  };
}

/// Keep an image index inside the list, wrapping at both ends; an empty list gives 0.
int wrapIndex(int index, int total) => total <= 0 ? 0 : index % total;

/// The zoom a press on an image gives: 1 goes to 2, anything else goes back to 1.
num nextZoom(num scale) => scale == 1 ? 2 : 1;

/// Which way a swipe went: 1 next, -1 previous, 0 none. It must be mostly horizontal and at least [threshold] long.
int swipeDirection(num dx, num dy, [num threshold = 48]) {
  if (dx.abs() < threshold || dx.abs() <= dy.abs()) return 0;
  return dx < 0 ? 1 : -1;
}

/// A number in the words of a locale, as the web's `Intl.NumberFormat` writes it (at most 3 decimals unless said).
String formatNumber(num n, {String locale = 'en_US', int? minimumFractionDigits, int? maximumFractionDigits}) {
  final least = minimumFractionDigits ?? math.min(0, maximumFractionDigits ?? 0);
  final most = maximumFractionDigits ?? math.max(least, 3);
  final known = Intl.verifiedLocale(locale, NumberFormat.localeExists, onFailure: (_) => 'en_US');
  final format = NumberFormat.decimalPattern(known)
    ..maximumFractionDigits = most
    ..minimumFractionDigits = math.min(least, most);
  // intl rounds the binary value; the web rounds the decimal one, halves away from zero.
  final rounded = n.isFinite ? _round(n.abs(), most) * n.sign : n;
  return format.format(rounded);
}
