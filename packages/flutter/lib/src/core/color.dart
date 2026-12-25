// Reading hex colours and the WCAG 2.x contrast of two colours.
import 'dart:math' as math;
import 'dart:ui' show Color;

/// `#abc`, `abc`, `#AABBCC` and ` #AbCdEf ` give `#aabbcc` style text; anything else gives null.
String? parseHex(String input) {
  final digits = RegExp(r'^#?([0-9a-f]{3}|[0-9a-f]{6})$', caseSensitive: false).firstMatch(input.trim())?[1];
  if (digits == null) return null;
  final full = digits.length == 3 ? digits.split('').map((c) => '$c$c').join() : digits;
  return '#${full.toLowerCase()}';
}

/// The opaque colour of a hex text, or null.
Color? colorFromHex(String input) {
  final hex = parseHex(input);
  return hex == null ? null : Color(0xFF000000 | int.parse(hex.substring(1), radix: 16));
}

// WCAG relative luminance of a `#rrggbb` text.
double _luminance(String hex) {
  double channel(int at) {
    final c = int.parse(hex.substring(at, at + 2), radix: 16) / 255;
    return c <= 0.03928 ? c / 12.92 : math.pow((c + 0.055) / 1.055, 2.4).toDouble();
  }

  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/// The contrast ratio (1 to 21) rounded down to 2 decimals, so it never reads as passing a threshold it misses; 0 for no hex colour.
double contrastRatio(String a, String b) {
  final x = parseHex(a);
  final y = parseHex(b);
  if (x == null || y == null) return 0;
  final la = _luminance(x);
  final lb = _luminance(y);
  return ((math.max(la, lb) + 0.05) / (math.min(la, lb) + 0.05) * 100).floorToDouble() / 100;
}

String _hexOf(Color color) => '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

/// [contrastRatio] of two colours; their opacity is not looked at.
double contrastOf(Color a, Color b) => contrastRatio(_hexOf(a), _hexOf(b));

/// The text colour on a tag filled with [fill]: black or white, whichever has more contrast.
Color tagFill(Color fill) {
  final l = _luminance(_hexOf(fill));
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? const Color(0xFFFFFFFF) : const Color(0xFF000000);
}
