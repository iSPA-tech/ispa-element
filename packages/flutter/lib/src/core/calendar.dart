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

/// Read a text written in [format] (no names, no week); null when it does not fit or names a day or time that does not exist.
/// A format with no date part takes the day from [base]; a missing month or day is 1, a missing time part is 0.
DateTime? parseDate(String text, String format, [DateTime? base]) {
  final from = base ?? DateTime.now();
  final order = <String>[];
  final source = StringBuffer();
  var last = 0;
  for (final m in _tokens.allMatches(format)) {
    source.write(RegExp.escape(format.substring(last, m.start)));
    last = m.end;
    final literal = m[1];
    if (literal != null) {
      source.write(RegExp.escape(literal));
    } else if (_parse[m[0]] case final pattern?) {
      order.add(m[0]!);
      source.write(pattern);
    } else {
      return null; // names and week numbers cannot be read back
    }
  }
  source.write(RegExp.escape(format.substring(last)));
  final found = RegExp('^$source\$').firstMatch(text.trim());
  if (found == null) return null;
  final v = <String, String>{for (var i = 0; i < order.length; i++) order[i]: found[i + 1]!};
  int? number(String a, [String? b]) {
    final s = v[a] ?? v[b];
    return s == null ? null : int.parse(s);
  }

  final hasDate = const ['YYYY', 'YY', 'MM', 'M', 'DD', 'D', 'Q'].any(v.containsKey);
  final short = number('YY');
  final quarter = number('Q');
  var year = number('YYYY') ?? (short == null ? null : 2000 + short);
  var month = number('MM', 'M') ?? (quarter == null ? null : (quarter - 1) * 3 + 1);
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
