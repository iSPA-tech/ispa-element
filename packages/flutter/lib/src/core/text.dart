// Text helpers: search folding, edit results, character counting.
import 'package:flutter/widgets.dart' show StringCharacters;

// Dart has no Unicode decomposition, so the Vietnamese, Latin-1 and Latin Extended-A letters are listed by their base.
const Map<String, String> _accented = {
  'a': 'ÀÁÂÃÄÅàáâãäåĀāĂăĄąẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặ',
  'c': 'ÇçĆćĈĉĊċČč',
  'd': 'ĎďĐđ',
  'e': 'ÈÉÊËèéêëĒēĔĕĖėĘęĚěẸẹẺẻẼẽẾếỀềỂểỄễỆệ',
  'g': 'ĜĝĞğĠġĢģ',
  'h': 'Ĥĥ',
  'i': 'ÌÍÎÏìíîïĨĩĪīĬĭĮįİỈỉỊị',
  'j': 'Ĵĵ',
  'k': 'Ķķ',
  'l': 'ĹĺĻļĽľ',
  'n': 'ÑñŃńŅņŇň',
  'o': 'ÒÓÔÕÖòóôõöŌōŎŏŐőƠơỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợ',
  'r': 'ŔŕŖŗŘř',
  's': 'ŚśŜŝŞşŠš',
  't': 'ŢţŤť',
  'u': 'ÙÚÛÜùúûüŨũŪūŬŭŮůŰűŲųƯưỤụỦủỨứỪừỬửỮữỰự',
  'w': 'Ŵŵ',
  'y': 'ÝýÿŶŷŸỲỳỴỵỶỷỸỹ',
  'z': 'ŹźŻżŽž',
};

final Map<int, String> _base = {
  for (final MapEntry(:key, :value) in _accented.entries)
    for (final rune in value.runes) rune: key,
};

/// Lower case, without accents, with đ as d, trimmed: "Đào tạo" becomes "dao tao".
String foldText(String text) {
  final out = StringBuffer();
  for (final rune in text.runes) {
    // Combining marks come from text that is already decomposed.
    if (rune >= 0x300 && rune <= 0x36F) continue;
    out.write(_base[rune] ?? String.fromCharCode(rune));
  }
  return out.toString().toLowerCase().trim();
}

/// What confirming an edit field does.
enum EditKind { save, unchanged, required }

/// The outcome for [text]: an empty required text stays open, the old value closes, anything else saves the trimmed `value`.
({EditKind kind, String? value}) editOutcome(String text, String? original, bool required) {
  final value = text.trim();
  if (value.isEmpty && required) return (kind: EditKind.required, value: null);
  if (value == (original ?? '').trim()) return (kind: EditKind.unchanged, value: null);
  return (kind: EditKind.save, value: value);
}

/// The characters a person sees: an emoji is one.
int countText(String text) => text.characters.length;

/// A formatted number as characters; digits carry their value so each can roll, the rest stay still.
List<({String char, int? digit})> odometerDigits(String formatted) => [
  for (final rune in formatted.runes) (char: String.fromCharCode(rune), digit: rune >= 0x30 && rune <= 0x39 ? rune - 0x30 : null),
];
