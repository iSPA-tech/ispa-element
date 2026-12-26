import 'package:flutter/widgets.dart';
import 'package:qr/qr.dart';

import '../theme/theme.dart';

/// How much of the code may be hidden and still be read.
enum IQrEcc { l, m, q, h }

/// The colour of the dark squares.
enum IQrColor { ink, primary }

/// A QR code for a link or a short text, dark on white in light and dark mode alike, so that a camera reads it.
///
/// Contract: packages/contracts/components/qr-code.md
class IQrCode extends StatelessWidget {
  const IQrCode({super.key, required this.value, this.size = 160, this.ecc = IQrEcc.m, this.icon, this.label, this.color = IQrColor.ink});

  final String value;

  /// The side, with the quiet zone around the code.
  final double size;

  /// Forced to [IQrEcc.h] with an [icon], which hides the middle of the code.
  final IQrEcc ecc;

  /// Drawn in the middle on a white square, a fifth of the width.
  final Widget? icon;

  /// What a screen reader calls it.
  final String? label;
  final IQrColor color;

  QrImage? _code() {
    final level = switch (icon == null ? ecc : IQrEcc.h) {
      IQrEcc.l => QrErrorCorrectLevel.L,
      IQrEcc.m => QrErrorCorrectLevel.M,
      IQrEcc.q => QrErrorCorrectLevel.Q,
      IQrEcc.h => QrErrorCorrectLevel.H,
    };
    try {
      return QrImage(QrCode.fromData(data: value, errorCorrectLevel: level));
    } on Exception {
      // The package throws for a text that no code can hold.
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final code = _code();
    // The squares are always those of the light theme: a phone reads dark on light best.
    final dark = switch (color) {
      IQrColor.ink => IspaColors.light.ink,
      IQrColor.primary => theme.isDark ? IspaColors.light.withPrimary(colors.primary).primaryInk : colors.primaryInk,
    };
    return ConstrainedBox(
      constraints: BoxConstraints(maxWidth: size),
      child: AspectRatio(
        aspectRatio: 1,
        child: code == null
            ? Container(
                alignment: Alignment.center,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  border: Border.all(color: colors.borderStrong),
                  borderRadius: BorderRadius.circular(theme.radius),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: SizedBox(
                    width: size - 24,
                    child: Text(
                      texts('ispa.qr-code.error', 'This text is too long for a QR code'),
                      textAlign: TextAlign.center,
                      style: theme.text(14, color: colors.inkMuted),
                    ),
                  ),
                ),
              )
            : Semantics(
                container: true,
                image: true,
                label: label ?? texts('ispa.qr-code.label', 'QR code'),
                value: value,
                child: ExcludeSemantics(
                  child: DecoratedBox(
                    decoration: BoxDecoration(color: const Color(0xFFFFFFFF), borderRadius: BorderRadius.circular(theme.radius)),
                    child: CustomPaint(
                      painter: _Squares(code, dark, value, ecc),
                      child: icon == null
                          ? null
                          : FractionallySizedBox(
                              widthFactor: 0.2,
                              heightFactor: 0.2,
                              child: ColoredBox(
                                color: const Color(0xFFFFFFFF),
                                child: Padding(
                                  padding: const EdgeInsets.all(2),
                                  child: FittedBox(child: icon),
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

class _Squares extends CustomPainter {
  const _Squares(this.code, this.color, this.value, this.ecc);

  final QrImage code;
  final Color color;
  final String value;
  final IQrEcc ecc;

  @override
  void paint(Canvas canvas, Size size) {
    // Four empty squares on every side.
    final cell = size.width / (code.moduleCount + 8);
    final path = Path();
    for (var row = 0; row < code.moduleCount; row++) {
      for (var column = 0; column < code.moduleCount; column++) {
        if (code.isDark(row, column)) path.addRect(Rect.fromLTWH((column + 4) * cell, (row + 4) * cell, cell, cell));
      }
    }
    // Without smoothing, so that no seam shows between two squares.
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..isAntiAlias = false,
    );
  }

  @override
  bool shouldRepaint(_Squares old) =>
      old.value != value || old.color != color || old.ecc != ecc || old.code.moduleCount != code.moduleCount;
}
