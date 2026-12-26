import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

/// How much of a code may be missing: about 7, 15, 25 and 30 percent.
enum IspaQrLevel {
  l(1, _l, _lBlocks),
  m(0, _m, _mBlocks),
  q(3, _q, _qBlocks),
  h(2, _h, _hBlocks);

  const IspaQrLevel(this.bits, this.repair, this.blocks);

  /// The two bits that name the level inside a code.
  final int bits;

  /// The repair bytes of one block and the number of blocks, for the versions 1 to 40 (ISO/IEC 18004, table 9).
  final List<int> repair;
  final List<int> blocks;
}

/// The squares of a QR code (ISO/IEC 18004), without the empty edge around it.
///
/// The package makes them itself, because an app often has a package for QR codes already, and two packages that ask for different versions
/// of one library cannot be installed together.
class IspaQr {
  IspaQr._(this.version, this.level) : size = version * 4 + 17, _dark = Uint8List(_area(version)), _fixed = Uint8List(_area(version)) {
    _drawPatterns();
  }

  static int _area(int version) => (version * 4 + 17) * (version * 4 + 17);

  /// The code for [text] in UTF-8, as small as the [level] allows, or null when no code can hold it. The [mask] is chosen by the rules of the
  /// standard unless it is given.
  static IspaQr? encode(String text, IspaQrLevel level, {int? mask}) {
    final bytes = utf8.encode(text);
    for (var version = 1; version <= 40; version++) {
      final capacity = _bytes(version) - level.repair[version - 1] * level.blocks[version - 1];
      // Four bits for the kind of data, then the length.
      if (12 + (version < 10 ? 0 : 8) + bytes.length * 8 > capacity * 8) continue;
      final code = IspaQr._(version, level).._drawData(_withRepair(_data(bytes, version, capacity), version, level));
      if (mask == null) {
        var least = 1 << 30;
        for (var candidate = 0; candidate < 8; candidate++) {
          code._apply(candidate);
          final penalty = code._penalty();
          if (penalty < least) (least, mask) = (penalty, candidate);
          code._apply(candidate);
        }
      }
      return code.._apply(mask!);
    }
    return null;
  }

  /// 1 to 40.
  final int version;
  final IspaQrLevel level;

  /// The number of squares on a side.
  final int size;
  final Uint8List _dark;

  /// The squares that are the same whatever the code says, which a mask leaves alone.
  final Uint8List _fixed;

  bool isDark(int row, int column) => _dark[row * size + column] == 1;

  void _set(int row, int column, bool dark) {
    _dark[row * size + column] = dark ? 1 : 0;
    _fixed[row * size + column] = 1;
  }

  void _drawPatterns() {
    for (var i = 0; i < size; i++) {
      _set(6, i, i.isEven);
      _set(i, 6, i.isEven);
    }
    // The three large squares in the corners, with the light line around them.
    for (final (row, column) in [(3, 3), (3, size - 4), (size - 4, 3)]) {
      for (var y = max(0, row - 4); y <= min(size - 1, row + 4); y++) {
        for (var x = max(0, column - 4); x <= min(size - 1, column + 4); x++) {
          final ring = max((y - row).abs(), (x - column).abs());
          _set(y, x, ring != 2 && ring != 4);
        }
      }
    }
    // The small ones, except where a large one stands.
    final places = _alignment(version);
    for (final row in places) {
      for (final column in places) {
        if ((row == 6 && (column == 6 || column == size - 7)) || (row == size - 7 && column == 6)) continue;
        for (var y = -2; y <= 2; y++) {
          for (var x = -2; x <= 2; x++) {
            _set(row + y, column + x, max(y.abs(), x.abs()) != 1);
          }
        }
      }
    }
    // Kept free here, written with the mask.
    _drawFormat(0);
    if (version >= 7) {
      final bits = version << 12 | _remainder(version, 0x1F25, 12);
      for (var i = 0; i < 18; i++) {
        final dark = bits >> i & 1 == 1;
        _set(i ~/ 3, size - 11 + i % 3, dark);
        _set(size - 11 + i % 3, i ~/ 3, dark);
      }
    }
  }

  void _drawFormat(int mask) {
    final data = level.bits << 3 | mask;
    final bits = (data << 10 | _remainder(data, 0x537, 10)) ^ 0x5412;
    for (var i = 0; i < 15; i++) {
      final dark = bits >> i & 1 == 1;
      // Around the first corner, past the dotted lines.
      if (i < 8) {
        _set(i < 6 ? i : i + 1, 8, dark);
        _set(8, size - 1 - i, dark);
      } else {
        _set(8, i == 8 ? 7 : 14 - i, dark);
        _set(size - 15 + i, 8, dark);
      }
    }
    _set(size - 8, 8, true);
  }

  /// Fills the free squares, two columns at a time, from the right and in turn upwards and downwards.
  void _drawData(Uint8List bytes) {
    var bit = 0;
    var up = true;
    for (var right = size - 1; right > 0; right -= 2) {
      if (right == 6) right = 5;
      for (var step = 0; step < size; step++) {
        final row = up ? size - 1 - step : step;
        for (final column in [right, right - 1]) {
          if (_fixed[row * size + column] == 1) continue;
          if (bit < bytes.length * 8) _dark[row * size + column] = bytes[bit >> 3] >> (7 - (bit & 7)) & 1;
          bit++;
        }
      }
      up = !up;
    }
  }

  /// Turns the squares of a mask over. A second time takes it away again.
  void _apply(int mask) {
    _drawFormat(mask);
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        if (_fixed[y * size + x] == 1) continue;
        final turn = switch (mask) {
          0 => (y + x).isEven,
          1 => y.isEven,
          2 => x % 3 == 0,
          3 => (y + x) % 3 == 0,
          4 => (y ~/ 2 + x ~/ 3).isEven,
          5 => y * x % 2 + y * x % 3 == 0,
          6 => (y * x % 2 + y * x % 3).isEven,
          _ => ((y + x) % 2 + y * x % 3).isEven,
        };
        if (turn) _dark[y * size + x] ^= 1;
      }
    }
  }

  /// How hard the code is to read: long lines, blocks and look-alikes of the corner squares count, and so does an uneven share of dark.
  int _penalty() {
    var penalty = 0;
    var dark = 0;
    for (final down in [false, true]) {
      for (var line = 0; line < size; line++) {
        var run = 0;
        var last = -1;
        // The last eleven squares as bits.
        var tail = 0;
        for (var i = 0; i < size; i++) {
          final square = _dark[down ? i * size + line : line * size + i];
          run = square == last ? run + 1 : 1;
          last = square;
          if (run == 5) penalty += 3;
          if (run > 5) penalty++;
          tail = (tail << 1 | square) & 0x7FF;
          if (i >= 10 && (tail == 0x05D || tail == 0x5D0)) penalty += 40;
          if (!down) dark += square;
        }
      }
    }
    for (var y = 1; y < size; y++) {
      for (var x = 1; x < size; x++) {
        final at = y * size + x;
        final sum = _dark[at] + _dark[at - 1] + _dark[at - size] + _dark[at - size - 1];
        if (sum == 0 || sum == 4) penalty += 3;
      }
    }
    return penalty + (dark * 20 - size * size * 10).abs() ~/ (size * size) * 10;
  }

  /// The bytes that fit in a version, those for repairs included.
  static int _bytes(int version) {
    var squares = (16 * version + 128) * version + 64;
    if (version >= 2) {
      final count = version ~/ 7 + 2;
      squares -= (25 * count - 10) * count - 55;
      if (version >= 7) squares -= 36;
    }
    return squares ~/ 8;
  }

  static List<int> _alignment(int version) {
    if (version == 1) return const [];
    final count = version ~/ 7 + 2;
    final step = (version * 8 + count * 3 + 5) ~/ (count * 4 - 4) * 2;
    return [6, for (var i = count - 2; i >= 0; i--) version * 4 + 10 - i * step];
  }

  static Uint8List _data(Uint8List text, int version, int capacity) {
    final out = Uint8List(capacity);
    var length = 0;
    void put(int value, int bits) {
      for (var i = bits - 1; i >= 0; i--, length++) {
        out[length >> 3] |= (value >> i & 1) << (7 - (length & 7));
      }
    }

    // 4 says that bytes follow.
    put(4, 4);
    put(text.length, version < 10 ? 8 : 16);
    for (final byte in text) {
      put(byte, 8);
    }
    // Up to four zeros end the text, then the byte is filled up and two bytes take turns.
    length = min(length + 4, capacity * 8);
    length = (length + 7) & ~7;
    for (var pad = 0xEC; length < capacity * 8; pad ^= 0xEC ^ 0x11) {
      put(pad, 8);
    }
    return out;
  }

  /// Splits the data into blocks, adds the repair bytes to each and takes one byte of every block in turn.
  static Uint8List _withRepair(Uint8List data, int version, IspaQrLevel level) {
    final count = level.blocks[version - 1];
    final repair = level.repair[version - 1];
    final total = _bytes(version);
    final short = total ~/ count - repair;
    final shortBlocks = count - total % count;
    final divisor = _divisor(repair);
    final blocks = <Uint8List>[];
    final repairs = <Uint8List>[];
    for (var i = 0, at = 0; i < count; i++) {
      final end = at + short + (i < shortBlocks ? 0 : 1);
      blocks.add(Uint8List.sublistView(data, at, end));
      repairs.add(_repairFor(blocks.last, divisor));
      at = end;
    }
    return Uint8List.fromList([
      for (var i = 0; i <= short; i++)
        for (final block in blocks)
          if (i < block.length) block[i],
      for (var i = 0; i < repair; i++)
        for (final block in repairs) block[i],
    ]);
  }

  /// The Reed-Solomon generator polynomial of a degree, without its first term.
  static Uint8List _divisor(int degree) {
    final out = Uint8List(degree)..[degree - 1] = 1;
    var root = 1;
    for (var i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) {
        out[j] = _times(out[j], root) ^ (j + 1 < degree ? out[j + 1] : 0);
      }
      root = _times(root, 2);
    }
    return out;
  }

  static Uint8List _repairFor(Uint8List data, Uint8List divisor) {
    final out = Uint8List(divisor.length);
    for (final byte in data) {
      final factor = byte ^ out[0];
      out.setRange(0, out.length - 1, out, 1);
      out[out.length - 1] = 0;
      for (var i = 0; i < out.length; i++) {
        out[i] ^= _times(divisor[i], factor);
      }
    }
    return out;
  }

  /// The product of two numbers of the field with 256 elements that QR codes use.
  static int _times(int a, int b) {
    var product = 0;
    for (var i = 7; i >= 0; i--) {
      product = product << 1 ^ (product >> 7) * 0x11D;
      product ^= (b >> i & 1) * a;
    }
    return product;
  }

  /// What is left of [value] times two to the power of [degree] after a division by [divisor], without carries.
  static int _remainder(int value, int divisor, int degree) {
    var rest = value;
    for (var i = 0; i < degree; i++) {
      rest = rest << 1 ^ (rest >> (degree - 1)) * divisor;
    }
    return rest;
  }
}

const _l = [
  7,
  10,
  15,
  20,
  26,
  18,
  20,
  24,
  30,
  18,
  20,
  24,
  26,
  30,
  22,
  24,
  28,
  30,
  28,
  28,
  28,
  28,
  30,
  30,
  26,
  28,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
];
const _m = [
  10,
  16,
  26,
  18,
  24,
  16,
  18,
  22,
  22,
  26,
  30,
  22,
  22,
  24,
  24,
  28,
  28,
  26,
  26,
  26,
  26,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
  28,
];
const _q = [
  13,
  22,
  18,
  26,
  18,
  24,
  18,
  22,
  20,
  24,
  28,
  26,
  24,
  20,
  30,
  24,
  28,
  28,
  26,
  30,
  28,
  30,
  30,
  30,
  30,
  28,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
];
const _h = [
  17,
  28,
  22,
  16,
  22,
  28,
  26,
  26,
  24,
  28,
  24,
  28,
  22,
  24,
  24,
  30,
  28,
  28,
  26,
  28,
  30,
  24,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
  30,
];
const _lBlocks = [
  1,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  4,
  4,
  4,
  4,
  4,
  6,
  6,
  6,
  6,
  7,
  8,
  8,
  9,
  9,
  10,
  12,
  12,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  19,
  20,
  21,
  22,
  24,
  25,
];
const _mBlocks = [
  1,
  1,
  1,
  2,
  2,
  4,
  4,
  4,
  5,
  5,
  5,
  8,
  9,
  9,
  10,
  10,
  11,
  13,
  14,
  16,
  17,
  17,
  18,
  20,
  21,
  23,
  25,
  26,
  28,
  29,
  31,
  33,
  35,
  37,
  38,
  40,
  43,
  45,
  47,
  49,
];
const _qBlocks = [
  1,
  1,
  2,
  2,
  4,
  4,
  6,
  6,
  8,
  8,
  8,
  10,
  12,
  16,
  12,
  17,
  16,
  18,
  21,
  20,
  23,
  23,
  25,
  27,
  29,
  34,
  34,
  35,
  38,
  40,
  43,
  45,
  48,
  51,
  53,
  56,
  59,
  62,
  65,
  68,
];
const _hBlocks = [
  1,
  1,
  2,
  4,
  4,
  4,
  5,
  6,
  8,
  8,
  11,
  11,
  16,
  16,
  18,
  16,
  19,
  21,
  25,
  25,
  25,
  34,
  30,
  32,
  35,
  37,
  40,
  42,
  45,
  48,
  51,
  54,
  57,
  60,
  63,
  66,
  70,
  74,
  77,
  81,
];
