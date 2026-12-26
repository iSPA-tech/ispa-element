import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/src/foundation/qr.dart';
import 'package:qr/qr.dart';

/// The levels in the order of [IspaQrLevel], as the qr package names them.
const _levels = [QrErrorCorrectLevel.L, QrErrorCorrectLevel.M, QrErrorCorrectLevel.Q, QrErrorCorrectLevel.H];

List<String> _rows(int size, bool Function(int row, int column) dark) => [
  for (var row = 0; row < size; row++) [for (var column = 0; column < size; column++) dark(row, column) ? '#' : '.'].join(),
];

void main() {
  test('every size and level draws the same squares as the qr package', () {
    var sizes = <int>{};
    for (final (index, level) in _levels.indexed) {
      for (var version = 1; version <= 40; version++) {
        // The longest text that fits this version, which also fills every block of it.
        var low = 0, high = 3000;
        while (low < high) {
          final middle = (low + high + 1) ~/ 2;
          final fits = QrCode.fromData(data: 'a' * middle, errorCorrectLevel: level);
          if (middle < 2954 && fits.typeNumber <= version && IspaQr.encode('a' * middle, IspaQrLevel.values[index]) != null) {
            low = middle;
          } else {
            high = middle - 1;
          }
        }
        final text = String.fromCharCodes([for (var i = 0; i < low; i++) 33 + (i * 7 + version) % 90]);
        final code = QrCode.fromData(data: text, errorCorrectLevel: level);
        expect(code.typeNumber, version);
        for (var mask = 0; mask < 8; mask++) {
          final expected = QrImage.withMaskPattern(code, mask);
          final own = IspaQr.encode(text, IspaQrLevel.values[index], mask: mask)!;
          expect(
            _rows(own.size, own.isDark),
            _rows(expected.moduleCount, expected.isDark),
            reason: 'version $version, level $level, mask $mask',
          );
          sizes.add(own.size);
        }
      }
    }
    expect(sizes, hasLength(40));
  });

  test('letters outside ASCII are kept as UTF-8', () {
    const text = 'Đơn hàng số 42: https://example.com/đơn-hàng';
    final expected = QrCode.fromUint8List(data: utf8.encode(text), errorCorrectLevel: QrErrorCorrectLevel.M);
    final own = IspaQr.encode(text, IspaQrLevel.m, mask: 3)!;
    final image = QrImage.withMaskPattern(expected, 3);
    expect(_rows(own.size, own.isDark), _rows(image.moduleCount, image.isDark));
  });

  test('without a mask it takes one of the eight', () {
    final own = IspaQr.encode('TICKET-42', IspaQrLevel.m)!;
    final all = [for (var mask = 0; mask < 8; mask++) IspaQr.encode('TICKET-42', IspaQrLevel.m, mask: mask)!];
    expect([for (final one in all) _rows(one.size, one.isDark).join()], contains(_rows(own.size, own.isDark).join()));
  });

  test('a text that no code can hold gives null', () {
    expect(IspaQr.encode('a' * 2953, IspaQrLevel.l)?.size, 177);
    expect(IspaQr.encode('a' * 2954, IspaQrLevel.l), isNull);
    expect(IspaQr.encode('a' * 1274, IspaQrLevel.h), isNull);
    expect(IspaQr.encode('', IspaQrLevel.m)?.size, 21);
  });
}
