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

/// A formatted value split into the figure and its unit (currency symbol or %).
({String main, String unit}) splitStatUnit(String text) {
  final match =
      RegExp(r'^(.*?)\s*(₫|%|VND|đ)$', unicode: true).firstMatch(text) ?? RegExp(r'^(₫|\$|€)\s*(.*)$', unicode: true).firstMatch(text);
  if (match == null) return (main: text, unit: '');
  return const ['₫', r'$', '€'].contains(match[1]) ? (main: match[2]!, unit: match[1]!) : (main: match[1]!, unit: match[2]!);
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
