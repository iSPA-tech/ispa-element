// Calendar logic for the date and time pickers. Weekdays are numbered as on the web: 0 Sunday to 6 Saturday.
import 'package:intl/date_symbol_data_local.dart';
import 'package:intl/date_symbols.dart';
import 'package:intl/intl.dart';

/// What a picker picks.
enum IspaPicker { date, week, month, quarter, year }

/// The day of [d] at midnight.
DateTime startOfDay(DateTime d) => DateTime(d.year, d.month, d.day);

/// [d] moved by [n] calendar days, with the same time of day.
DateTime addDays(DateTime d, int n) => DateTime(d.year, d.month, d.day + n, d.hour, d.minute, d.second, d.millisecond, d.microsecond);

/// [d] moved by [n] months; a day the target month does not have becomes its last day.
DateTime addMonths(DateTime d, int n) {
  final total = d.year * 12 + d.month - 1 + n;
  final year = (total / 12).floor();
  final month = total - year * 12 + 1;
  final last = DateTime(year, month + 1, 0).day;
  return DateTime(year, month, d.day < last ? d.day : last, d.hour, d.minute, d.second, d.millisecond, d.microsecond);
}

/// [d] moved by [n] years, clamped like [addMonths].
DateTime addYears(DateTime d, int n) => addMonths(d, n * 12);

/// Whether both fall on one calendar day.
bool isSameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

/// Negative when [a] is the earlier day, zero for the same day.
int compareDay(DateTime a, DateTime b) => startOfDay(a).millisecondsSinceEpoch - startOfDay(b).millisecondsSinceEpoch;

/// The quarter, 1 to 4.
int quarterOf(DateTime d) => (d.month - 1) ~/ 3 + 1;

String _pad(int n, [int width = 2]) => '$n'.padLeft(width, '0');

/// `2026-12-14`: the key of a day, and a stable sort key.
String dayKey(DateTime d) => '${_pad(d.year, 4)}-${_pad(d.month)}-${_pad(d.day)}';

// The Thursday of the ISO week, in UTC so that a clock change cannot shorten a day: its year owns the week.
DateTime _isoThursday(DateTime d) => DateTime.utc(d.year, d.month, d.day + 4 - d.weekday);

/// ISO 8601 week number (weeks start on Monday, week 1 holds the first Thursday).
int isoWeek(DateTime d) {
  final t = _isoThursday(d);
  return t.difference(DateTime.utc(t.year)).inDays ~/ 7 + 1;
}

bool _ready = false;

// The data of every locale is there as soon as the call returns.
void _init() {
  if (_ready) return;
  initializeDateFormatting('en_US');
  _ready = true;
}

DateSymbols _symbols(String locale) {
  _init();
  final known = Intl.verifiedLocale(locale, DateFormat.localeExists, onFailure: (_) => 'en_US')!;
  return DateFormat.yMd(known).dateSymbols;
}

/// The first day of the week of a locale: 0 Sunday to 6 Saturday.
// intl counts from Monday.
int weekStartOf(String locale) => (_symbols(locale).FIRSTDAYOFWEEK + 1) % 7;

/// The 42 days (six weeks) that show a month, starting on [weekStart]; [month] is 1 to 12.
List<DateTime> monthGrid(int year, int month, [int weekStart = 1]) {
  final back = (DateTime(year, month).weekday % 7 - weekStart + 7) % 7;
  return List.generate(42, (i) => DateTime(year, month, 1 - back + i));
}

/// The twelve month names of a locale, January first.
List<String> monthNames(String locale, {bool short = false}) {
  final symbols = _symbols(locale);
  return List.of(short ? symbols.STANDALONESHORTMONTHS : symbols.STANDALONEMONTHS);
}

/// The seven weekday names of a locale, starting on [weekStart].
List<String> weekdayNames(String locale, int weekStart, {bool narrow = false}) {
  final symbols = _symbols(locale);
  final names = narrow ? symbols.STANDALONENARROWWEEKDAYS : symbols.STANDALONESHORTWEEKDAYS;
  return List.generate(7, (i) => names[(weekStart + i) % 7]);
}

final RegExp _tokens = RegExp(r'\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|A|a|Q|WW|W|GGGG');

/// Format with dayjs tokens: YYYY YY MMMM MMM MM M DD D HH H hh h mm m ss s A a Q WW W GGGG, and `[text]` kept as it is.
String formatDate(DateTime d, String format, [String locale = 'en-US']) {
  final h12 = d.hour % 12 == 0 ? 12 : d.hour % 12;
  return format.replaceAllMapped(_tokens, (m) {
    final literal = m[1];
    if (literal != null) return literal;
    return switch (m[0]!) {
      'YYYY' => _pad(d.year, 4),
      'YY' => _pad(d.year % 100),
      'MMMM' => monthNames(locale)[d.month - 1],
      'MMM' => monthNames(locale, short: true)[d.month - 1],
      'MM' => _pad(d.month),
      'M' => '${d.month}',
      'DD' => _pad(d.day),
      'D' => '${d.day}',
      'HH' => _pad(d.hour),
      'H' => '${d.hour}',
      'hh' => _pad(h12),
      'h' => '$h12',
      'mm' => _pad(d.minute),
      'm' => '${d.minute}',
      'ss' => _pad(d.second),
      's' => '${d.second}',
      'A' => d.hour < 12 ? 'AM' : 'PM',
      'a' => d.hour < 12 ? 'am' : 'pm',
      'Q' => '${quarterOf(d)}',
      'WW' => _pad(isoWeek(d)),
      'GGGG' => _pad(_isoThursday(d).year, 4),
      _ => '${isoWeek(d)}', // W
    };
  });
}

const Map<String, String> _parse = {
  'YYYY': r'(\d{4})',
  'YY': r'(\d{2})',
  'MM': r'(\d{2})',
  'M': r'(\d{1,2})',
  'DD': r'(\d{2})',
  'D': r'(\d{1,2})',
  'HH': r'(\d{2})',
  'H': r'(\d{1,2})',
  'hh': r'(\d{2})',
  'h': r'(\d{1,2})',
  'mm': r'(\d{2})',
  'm': r'(\d{1,2})',
  'ss': r'(\d{2})',
  's': r'(\d{1,2})',
  'A': '([AaPp][Mm])',
  'a': '([AaPp][Mm])',
  'Q': '([1-4])',
};

/// A text in one spelling, to compare month names in any case. A few locales write a no-break space.
String _fold(String text) => text.replaceAll(RegExp('[\u00a0\u202f]'), ' ').toLowerCase();

/// Read a text written in [format] (no week). A month name is read as [formatDate] writes it in [locale], in upper or lower case. Null when the
/// text does not fit, when more than one date fits it, or when it names a day or time that does not exist.
/// A format with no date part takes the day from [base]; a missing month or day is 1, a missing time part is 0.
/// Unlike the web packages, it does not normalise accents and has no lower case by language: the Turkish `KASIM` is refused.
DateTime? parseDate(String text, String format, [DateTime? base, String locale = 'en-US']) {
  final from = base ?? DateTime.now();
  final tokens = _tokens.allMatches(format).toList();
  final named = tokens.any((m) => m[0] == 'MMMM' || m[0] == 'MMM');
  String plain(String part) => RegExp.escape(named ? _fold(part) : part);
  final names = <String, List<String>>{};
  final order = <String>[];
  // The same pattern twice: one takes as much as it can for each part, the other as little. Only when both agree is there one way to read it.
  final most = StringBuffer('^');
  final least = StringBuffer('^');
  void both(String part) {
    most.write(part);
    least.write(part);
  }

  var last = 0;
  for (final m in tokens) {
    both(plain(format.substring(last, m.start)));
    last = m.end;
    final token = m[0]!;
    final literal = m[1];
    if (literal != null) {
      both(plain(literal));
    } else if (token == 'MMMM' || token == 'MMM') {
      final list = names[token] = [for (final name in monthNames(locale, short: token == 'MMM')) _fold(name)];
      final sorted = list.map(RegExp.escape).toList()..sort((a, b) => b.length - a.length);
      order.add(token);
      most.write('(${sorted.join('|')})');
      least.write('(${sorted.reversed.join('|')})');
    } else if (_parse[token] case final pattern?) {
      order.add(token);
      most.write(pattern);
      least.write(pattern.replaceFirst('{1,2}', '{1,2}?'));
    } else {
      return null; // a week number cannot be read back
    }
  }
  both('${plain(format.substring(last))}\$');
  final given = named ? _fold(text.trim()) : text.trim();
  final found = RegExp('$most').firstMatch(given);
  if (found == null) return null;
  final other = RegExp('$least').firstMatch(given)!;
  for (var i = 1; i <= order.length; i++) {
    if (found[i] != other[i]) return null;
  }
  final v = <String, String>{for (var i = 0; i < order.length; i++) order[i]: found[i + 1]!};
  int? number(String a, [String? b]) {
    final s = v[a] ?? v[b];
    return s == null ? null : int.parse(s);
  }

  final months = <int>{?number('MM', 'M')};
  for (final MapEntry(key: token, value: list) in names.entries) {
    final at = list.indexOf(v[token]!);
    // Two months of one name: nobody can tell which.
    if (list.lastIndexOf(v[token]!) != at) return null;
    months.add(at + 1);
  }
  // A format with the number and the name of the month: the two have to be one month.
  if (months.length > 1) return null;

  final hasDate = const ['YYYY', 'YY', 'MMMM', 'MMM', 'MM', 'M', 'DD', 'D', 'Q'].any(v.containsKey);
  final short = number('YY');
  final quarter = number('Q');
  var year = number('YYYY') ?? (short == null ? null : 2000 + short);
  var month = months.firstOrNull ?? (quarter == null ? null : (quarter - 1) * 3 + 1);
  var day = number('DD', 'D');
  if (!hasDate) (year, month, day) = (from.year, from.month, from.day);
  year ??= from.year;
  month ??= 1;
  day ??= 1;
  var hour = number('HH', 'H');
  final h12 = number('hh', 'h');
  final minute = number('mm', 'm') ?? 0;
  final second = number('ss', 's') ?? 0;
  // DateTime rolls these over into the next hour or day without a word.
  if ((hour ?? 0) > 23 || (h12 ?? 0) > 12 || minute > 59 || second > 59) return null;
  if (hour == null && h12 != null) {
    final pm = (v['A'] ?? v['a'] ?? 'am').toLowerCase() == 'pm';
    hour = h12 % 12 + (pm ? 12 : 0);
  }
  // The web reads a year below 100 as 19xx, which then does not match what was typed.
  if (year < 100) return null;
  final out = DateTime(year, month, day, hour ?? 0, minute, second);
  return out.year == year && out.month == month && out.day == day ? out : null;
}
