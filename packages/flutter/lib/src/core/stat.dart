// The numbers of a stat tile: the change in percent and the text of the value.
import 'package:intl/intl.dart';

import 'numbers.dart';

/// Text of a number. [format] is `number`, `currency` or `percent`; [compact] shortens from one million up.
String formatStat(
  num n, {
  required String locale,
  String format = 'number',
  int fractionDigits = 0,
  String currency = 'VND',
  bool compact = false,
}) {
  if (format == 'percent') return '${formatNumber(n, locale: locale, maximumFractionDigits: 1)}%';
  final known = Intl.verifiedLocale(locale, NumberFormat.localeExists, onFailure: (_) => 'en_US');
  final short = compact && n.abs() >= 1000000;
  if (format == 'currency') {
    if (short) {
      final pattern = NumberFormat.compactSimpleCurrency(locale: known, name: currency)
        ..minimumFractionDigits = 0
        ..maximumFractionDigits = 1;
      return pattern.format(n);
    }
    return NumberFormat.simpleCurrency(locale: known, name: currency, decimalDigits: 0).format(n.round());
  }
  if (short) {
    final pattern = NumberFormat.compact(locale: known)
      ..minimumFractionDigits = 0
      ..maximumFractionDigits = 1;
    return pattern.format(n);
  }
  return formatNumber(n, locale: locale, maximumFractionDigits: format == 'number' ? fractionDigits : 0);
}

/// A formatted value split into the figure and its unit (currency symbol or %). `before` says the locale writes the unit in
/// front of the figure. A minus in front of the symbol (`-$5`) keeps the text whole, because the unit would stand between the minus
/// and the figure.
({String main, String unit, bool before}) splitStatUnit(String text) {
  final after = RegExp(r'^(.*?)\s*(₫|\$|€|%|VND|đ)$', unicode: true).firstMatch(text);
  if (after != null) return (main: after[1]!, unit: after[2]!, before: false);
  final front = RegExp(r'^(₫|\$|€)\s*(.*)$', unicode: true).firstMatch(text);
  if (front != null) return (main: front[2]!, unit: front[1]!, before: true);
  return (main: text, unit: '', before: false);
}

/// The change in percent: [delta], else derived from [previous] when that is above 0, else null.
num? statDelta(num? value, num? delta, num? previous) {
  // Rounded to the one decimal shown first, so a change that reads 0% has no sign, arrow or colour.
  num round(num n) => n.sign * (n.abs() * 10).round() / 10;
  if (delta != null && delta.isFinite) return round(delta);
  if (previous != null && previous.isFinite && previous > 0 && value != null && value.isFinite) {
    return round((value - previous) / previous * 100);
  }
  return null;
}

/// The change with its sign and percent mark.
String statDeltaText(num delta, String locale) {
  final sign = delta > 0 ? '+' : (delta < 0 ? '-' : '');
  return '$sign${formatNumber(delta.abs(), locale: locale, maximumFractionDigits: 1)}%';
}
