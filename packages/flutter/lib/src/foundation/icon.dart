import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';

import '../theme/tokens.g.dart';

/// The drawing of an icon: SVG path data for a 20 by 20 box, filled with the even-odd rule, or drawn as a line when [stroke] is set.
@immutable
class IspaIconData {
  const IspaIconData(this.path, {this.stroke});

  final String path;

  /// The width of the line, in units of the box.
  final double? stroke;
}

/// The icons that the components use.
abstract final class IspaIcons {
  static const check = IspaIconData('M4.5 10.5l3.5 3.5 7.5-8', stroke: 2);
  static const minus = IspaIconData('M5 10h10', stroke: 2);
  static const plus = IspaIconData('M10 4.5v11M4.5 10h11', stroke: 1.75);
  static const close = IspaIconData(ispaCloseIcon);
  static const chevronDown = IspaIconData('M5.5 7.75L10 12.25l4.5-4.5', stroke: 1.75);
  static const chevronUp = IspaIconData('M5.5 12.25L10 7.75l4.5 4.5', stroke: 1.75);
  static const chevronLeft = IspaIconData('M12.25 5.5L7.75 10l4.5 4.5', stroke: 1.75);
  static const chevronRight = IspaIconData('M7.75 5.5l4.5 4.5-4.5 4.5', stroke: 1.75);
  static const chevronsLeft = IspaIconData('M10 5.5L5.5 10l4.5 4.5M15 5.5L10.5 10l4.5 4.5', stroke: 1.75);
  static const chevronsRight = IspaIconData('M5 5.5L9.5 10 5 14.5M10 5.5l4.5 4.5-4.5 4.5', stroke: 1.75);
  static const arrowUp = IspaIconData('M10 15.5v-11M5.5 9L10 4.5 14.5 9', stroke: 1.75);
  static const arrowDown = IspaIconData('M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5', stroke: 1.75);
  static const search = IspaIconData('M14.25 9a5.25 5.25 0 1 1-10.5 0 5.25 5.25 0 0 1 10.5 0zM13 13l4 4', stroke: 1.75);
  static const eye = IspaIconData(
    'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM12.25 10a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0z',
    stroke: 1.5,
  );
  static const eyeOff = IspaIconData(
    'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM12.25 10a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0zM3.5 3.5l13 13',
    stroke: 1.5,
  );
  static const calendar = IspaIconData(
    'M4.5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5V6a1.5 1.5 0 0 1 1.5-1.5zM3 8.5h14M6.75 3v3M13.25 3v3',
    stroke: 1.5,
  );
  static const clock = IspaIconData('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM10 6v4.25l2.75 1.75', stroke: 1.5);
  static const copy = IspaIconData(
    'M8 7h7.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 16V8.5A1.5 1.5 0 0 1 8 7zM4 13V4.5A1.5 1.5 0 0 1 5.5 3H13',
    stroke: 1.5,
  );
  static const pencil = IspaIconData('M13.5 3.5l3 3L7 16l-3.75.75L4 13z', stroke: 1.5);
  static const star = IspaIconData('M10 2.25l2.39 4.85 5.36.78-3.88 3.78.92 5.33L10 14.47l-4.79 2.52.92-5.33L2.25 7.88l5.36-.78z');
  static const list = IspaIconData('M7.5 5h9M7.5 10h9M7.5 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01', stroke: 1.75);
  static const sort = IspaIconData('M6.5 8L10 4.5 13.5 8M6.5 12l3.5 3.5 3.5-3.5', stroke: 1.75);
  static const image = IspaIconData(
    'M4.5 3.5h11A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM3.5 14l4-4 3.5 3.5 2-2 3.5 3.5M13.75 7.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z',
    stroke: 1.5,
  );
  static const info = IspaIconData(_info);
  static const _info =
      'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z';

  /// The icon of a tone: `info`, `success`, `warning`, `danger`, or the default one for any other name.
  static IspaIconData status(String tone) => IspaIconData(ispaStatusIcons[tone] ?? ispaStatusIcons['default']!);
}

/// Draws an [IspaIconData] in the size and colour of the [IconTheme] around it, like an icon of a font.
class IIcon extends StatelessWidget {
  const IIcon(this.icon, {super.key, this.size, this.color, this.label});

  final IspaIconData icon;
  final double? size;
  final Color? color;

  /// What a screen reader says. Without one the icon is decoration.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final theme = IconTheme.of(context);
    final painted = CustomPaint(
      size: Size.square(size ?? theme.size ?? 20),
      painter: _IconPainter(icon, color ?? theme.color ?? DefaultTextStyle.of(context).style.color ?? const Color(0xFF000000)),
    );
    return label == null ? ExcludeSemantics(child: painted) : Semantics(label: label, image: true, child: painted);
  }
}

class _IconPainter extends CustomPainter {
  const _IconPainter(this.icon, this.color);

  final IspaIconData icon;
  final Color color;
  static final _paths = <String, ui.Path>{};

  @override
  void paint(Canvas canvas, Size size) {
    final path = _paths[icon.path] ??= parseSvgPath(icon.path)..fillType = ui.PathFillType.evenOdd;
    final paint = Paint()..color = color;
    if (icon.stroke case final width?) {
      paint
        ..style = PaintingStyle.stroke
        ..strokeWidth = width
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
    }
    canvas.scale(size.width / 20, size.height / 20);
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(_IconPainter old) => old.icon.path != icon.path || old.icon.stroke != icon.stroke || old.color != color;
}

/// The path of SVG path data. It knows every command except the smooth quadratic one (`T`).
@visibleForTesting
ui.Path parseSvgPath(String data) {
  final path = ui.Path();
  final tokens = RegExp(r'[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?').allMatches(data).toList();
  var i = 0;
  var at = Offset.zero;
  var start = Offset.zero;
  var control = Offset.zero;
  var command = '';
  // The two flags of an arc may be written without a space after them ("0 11-16 0"): `text` is what is left of such a token.
  String? rest;
  String next() {
    final text = rest ?? tokens[i++][0]!;
    rest = null;
    return text;
  }

  double number() => double.parse(next());
  bool flag() {
    final text = next();
    if (text.length > 1) rest = text.substring(1);
    return text.startsWith('1');
  }

  while (i < tokens.length || rest != null) {
    if (rest == null && RegExp('[a-zA-Z]').hasMatch(tokens[i][0]!)) command = tokens[i++][0]!;
    final relative = command == command.toLowerCase();
    Offset point() {
      final p = Offset(number(), number());
      return relative ? at + p : p;
    }

    final kind = command.toUpperCase();
    switch (kind) {
      case 'M':
        start = at = point();
        path.moveTo(at.dx, at.dy);
        // More points after a move are lines.
        command = relative ? 'l' : 'L';
      case 'L':
        at = point();
        path.lineTo(at.dx, at.dy);
      case 'H':
        final x = number();
        at = Offset(relative ? at.dx + x : x, at.dy);
        path.lineTo(at.dx, at.dy);
      case 'V':
        final y = number();
        at = Offset(at.dx, relative ? at.dy + y : y);
        path.lineTo(at.dx, at.dy);
      case 'C' || 'S':
        final a = kind == 'S' ? at * 2 - control : point();
        final b = point();
        final end = point();
        path.cubicTo(a.dx, a.dy, b.dx, b.dy, end.dx, end.dy);
        control = b;
        at = end;
      case 'Q':
        final a = point();
        final end = point();
        path.quadraticBezierTo(a.dx, a.dy, end.dx, end.dy);
        at = end;
      case 'A':
        final radius = Radius.elliptical(number(), number());
        final rotation = number();
        final (large, sweep) = (flag(), flag());
        at = point();
        path.arcToPoint(at, radius: radius, rotation: rotation, largeArc: large, clockwise: sweep);
      case 'Z':
        path.close();
        at = start;
      default:
        throw FormatException('Not a path command: $command', data);
    }
    if (kind != 'C' && kind != 'S') control = at;
  }
  return path;
}
