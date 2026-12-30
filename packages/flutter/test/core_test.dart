// The Dart core against the results the web core recorded in fixtures/core.json.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/src/core/calendar.dart';
import 'package:ispa_element/src/core/color.dart';
import 'package:ispa_element/src/core/countdown.dart';
import 'package:ispa_element/src/core/descriptions.dart';
import 'package:ispa_element/src/core/numbers.dart';
import 'package:ispa_element/src/core/pages.dart';
import 'package:ispa_element/src/core/stat.dart';
import 'package:ispa_element/src/core/table.dart';
import 'package:ispa_element/src/core/text.dart';
import 'package:ispa_element/src/core/toast_queue.dart';
import 'package:ispa_element/src/core/tree.dart';

const _undefined = #undefined;

Object? _decode(Object? v) {
  if (v is List) return v.map(_decode).toList();
  if (v is Map) {
    if (v['date'] case final List<dynamic> d) return DateTime(d[0] as int, d[1] as int, d[2] as int, d[3] as int, d[4] as int, d[5] as int);
    if (v['number'] case final String s) return double.parse(s);
    if (v['undefined'] == true) return _undefined;
    return v.map((key, value) => MapEntry(key as String, _decode(value)));
  }
  return v;
}

/// Numbers compare by value with a tolerance, whatever their type.
Object? _close(Object? expected) {
  if (expected is num) return closeTo(expected, 1e-9);
  if (expected is List) return equals(expected.map(_close).toList());
  if (expected is Map) return equals(expected.map((key, value) => MapEntry(key, _close(value))));
  return equals(expected);
}

NumberLimits _limits(Object? v) {
  final map = v as Map<String, dynamic>;
  return NumberLimits(min: map['min'] as num, max: map['max'] as num, precision: map['precision'] as int?);
}

SortOrder? _order(Object? v) => v == null ? null : SortOrder.values.byName(v as String);

final Map<String, Object? Function(List<dynamic> a)> _calls = {
  'addMonths': (a) => addMonths(a[0] as DateTime, a[1] as int),
  'isoWeek': (a) => isoWeek(a[0] as DateTime),
  'quarterOf': (a) => quarterOf(a[0] as DateTime),
  'dayKey': (a) => dayKey(a[0] as DateTime),
  'monthGrid': (a) => monthGrid(a[0] as int, a[1] as int, a[2] as int),
  'formatDate': (a) => formatDate(a[0] as DateTime, a[1] as String, a[2] as String),
  'parseDate': (a) => parseDate(a[0] as String, a[1] as String, a[2] as DateTime),
  'countdownParts': (a) {
    final r = countdownParts(a[0] as num, a[1] as num, [for (final u in a[2] as List) CountdownUnit.values.byName(u as String)]);
    return {'done': r.done, 'parts': r.parts.map((unit, n) => MapEntry(unit.name, n))};
  },
  'toNumberValue': (a) => toNumberValue(a[0]),
  'fixNumber': (a) => fixNumber(a[0] as num, a[1] as int?),
  'plainNumber': (a) => plainNumber(a[0] as num, a[1] as int?),
  'parseNumberText': (a) => parseNumberText(a[0] as String),
  'typedNumber': (a) {
    final r = typedNumber(a[0] as String, _limits(a[1]));
    return r.report ? r.value : _undefined;
  },
  'settledNumber': (a) => settledNumber(a[0] as String, a[1] as num?, _limits(a[2])),
  'stepNumber': (a) {
    final r = stepNumber(a[0] as num?, a[1] as int, a[2] as Object, a[3] as num, _limits(a[4]));
    return {'value': r.value, 'offset': r.offset};
  },
  'pageCount': (a) => pageCount(a[0] as int, a[1] as int),
  'pageAfterResize': (a) => pageAfterResize(a[0] as int, a[1] as int, a[2] as int, a[3] as int, keepItem: a[4] == 'item'),
  'pageRange': (a) {
    final r = pageRange(a[0] as int, a[1] as int, a[2] as int);
    return [r.first, r.last];
  },
  'pageWindow': (a) => [
    for (final slot in pageWindow(a[0] as int, a[1] as int, a[2] as bool))
      switch (slot) {
        PageNumber(:final page) => page,
        PrevJump() => 'prev',
        NextJump() => 'next',
      },
  ],
  'clampPercent': (a) => a.length > 1 ? clampPercent(a[0], a[1] as num) : clampPercent(a[0]),
  'snapToStep': (a) => snapToStep(a[0] as num, a[1] as num, a[2] as num, a[3] as num),
  'ratioOf': (a) => ratioOf(a[0] as num, a[1] as num, a[2] as num),
  'valueAtRatio': (a) => valueAtRatio(a[0] as num, a[1] as num, a[2] as num, a[3] as num),
  'sliderKey': (a) => sliderKey(a[0] as String, a[1] as num, a[2] as num, a[3] as num, a[4] as num),
  'statDelta': (a) => statDelta(a[0] as num?, a[1] as num?, a[2] as num?),
  'splitStatUnit': (a) {
    final r = splitStatUnit(a[0] as String);
    return {'main': r.main, 'unit': r.unit, 'before': r.before};
  },
  'parseHex': (a) => parseHex(a[0] as String),
  'contrastRatio': (a) => contrastRatio(a[0] as String, a[1] as String),
  'foldText': (a) => foldText(a[0] as String),
  'editOutcome': (a) {
    final r = editOutcome(a[0] as String, a[1] as String?, a[2] as bool);
    return {'kind': r.kind.name, if (r.value != null) 'value': r.value};
  },
  'wrapIndex': (a) => wrapIndex(a[0] as int, a[1] as int),
  'odometerDigits': (a) => [
    for (final c in odometerDigits(a[0] as String)) {'char': c.char, 'digit': c.digit},
  ],
  'nextSortOrder': (a) {
    final current = _order(a[0]);
    final next = a.length > 1 ? nextSortOrder(current, [for (final d in a[1] as List) _order(d)]) : nextSortOrder(current);
    return next?.name;
  },
  'pageRecords': (a) {
    final page = a[1];
    return pageRecords(
      a[0] as List<dynamic>,
      page is Map ? PageState(current: page['current'] as int, pageSize: page['pageSize'] as int, total: page['total'] as int?) : null,
    );
  },
  'descriptionRows': (a) => [
    for (final row in descriptionRows<int>((a[0] as List).cast<int>(), a[1] as int, (span) => span)) [for (final cell in row) cell.span],
  ],
  'sortRecords': (a) => sortRecords<int>((a[0] as List).cast<int>(), (x, y) => x % 10 - y % 10, _order(a[1])),
};

void main() {
  final fixture = jsonDecode(File('test/fixtures/core.json').readAsStringSync()) as Map<String, dynamic>;
  final roots = buildTree<Map<String, dynamic>, String>(
    ((fixture['tree'] as Map)['data'] as List).cast<Map<String, dynamic>>(),
    keyOf: (item) => item['key'] as String,
    childrenOf: (item) => (item['children'] as List?)?.cast<Map<String, dynamic>>(),
    disabledOf: (item) => item['disabled'] == true,
  );
  final all = flattenTree(roots, {'a', 'a3', 'b'});
  Set<String> keys(Object? v) => (v as List).cast<String>().toSet();

  final calls = <String, Object? Function(List<dynamic> a)>{
    ..._calls,
    'flattenTree': (a) => [
      for (final row in flattenTree(roots, keys(a[0]))) [row.node.key, row.level, row.posInSet, row.setSize],
    ],
    'allExpandableKeys': (a) => allExpandableKeys(roots),
    'checkInfo': (a) {
      final r = checkInfo(roots, keys(a[0]));
      return {'checked': r.checked.toList()..sort(), 'half': r.half.toList()..sort()};
    },
    'toggleCheck': (a) => toggleCheck(roots, keys(a[0]), all.firstWhere((row) => row.node.key == a[1]).node),
  };

  group('fixture', () {
    for (final MapEntry(key: name, value: list) in fixture.entries) {
      if (name == 'tree') continue;
      test(name, () {
        for (final item in list as List) {
          final args = _decode((item as Map)['args']) as List<dynamic>;
          final expected = _decode(item['result']);
          final reason = '$name ${jsonEncode(item['args'])}';
          if (name == 'tagFill') {
            // The port takes a Color and gives only the text colour.
            final fill = colorFromHex(args[0] as String);
            expect(
              fill == null ? null : tagFill(fill),
              expected == null ? null : colorFromHex((expected as Map)['color'] as String),
              reason: reason,
            );
          } else {
            expect(calls, contains(name));
            expect(calls[name]!(args), _close(expected), reason: reason);
          }
        }
      });
    }
  });

  test('formatStat', () {
    String f(num n, {String locale = 'en-US', String format = 'number', int digits = 0, String currency = 'USD', bool compact = false}) =>
        formatStat(n, locale: locale, format: format, fractionDigits: digits, currency: currency, compact: compact);
    expect(f(1234.5678, digits: 2), '1,234.57');
    expect(f(1.005, digits: 2), '1.01');
    expect(f(1234567, locale: 'vi-VN'), '1.234.567');
    expect(f(12.25, format: 'percent'), '12.3%');
    expect(f(1234567, compact: true), '1.2M');
    expect(f(123456789, compact: true), '123.5M');
    expect(f(1000000, compact: true), '1M');
    expect(f(-2500000, compact: true), '-2.5M');
    expect(f(999999, compact: true), '999,999');
    expect(f(1234567, format: 'currency'), r'$1,234,567');
    expect(f(1234567, format: 'currency', compact: true), r'$1.2M');
    expect(f(1234567, locale: 'vi-VN', format: 'currency', currency: 'VND').replaceAll('\u00a0', ' '), '1.234.567 ₫');
    expect(statDeltaText(-12.34, 'en-US'), '-12.3%');
    expect(statDeltaText(5, 'vi-VN'), '+5%');
  });

  test('formatNumber and jsText edges', () {
    expect(formatNumber(2.0, minimumFractionDigits: 2), '2.00');
    expect(formatNumber(3.14159), '3.142');
    expect(plainNumber(5.0, null), '5');
    expect(plainNumber(1e21, null), '1e+21');
    expect(fixNumber(-2.5, 0), -2);
  });

  test('month names, weekdays and week start', () {
    expect(monthNames('vi'), hasLength(12));
    expect(monthNames('vi').first.toLowerCase(), 'tháng 1');
    expect(monthNames('vi_VN'), monthNames('vi-VN'));
    expect(monthNames('zz-ZZ'), monthNames('en-US'));
    expect(weekdayNames('en-US', 1).first, 'Mon');
    expect(weekdayNames('en-US', 0, narrow: true).first, 'S');
    expect(weekStartOf('en-US'), 0);
    expect(weekStartOf('vi-VN'), 1);
  });

  test('countdownWords', () {
    String word(CountdownUnit unit, int n) => '$n ${unit.name}';
    expect(countdownWords({CountdownUnit.days: 2, CountdownUnit.hours: 0, CountdownUnit.seconds: 5}, word: word), '2 days');
    expect(countdownWords({CountdownUnit.hours: 0, CountdownUnit.minutes: 0}, word: word), '0 minutes');
    expect(countdownWords({CountdownUnit.seconds: 5}, word: word), '5 seconds');
  });

  test('countText counts characters as seen', () {
    expect(countText('a👨‍👩‍👧é'), 3);
    expect(foldText('e\u0301'), 'e');
  });

  // testWidgets gives fake time, and its clock moves with pump.
  testWidgets('toast queue', (tester) async {
    final queue = ToastQueue<String>(max: 2, now: () => tester.binding.clock.now());
    final closed = <String>[];
    var list = <Toast<String>>[];
    ToastInput<String> toast(String text, {num duration = 3, String? key, ToastAction? action}) => ToastInput(
      content: text,
      variant: ToastVariant.info,
      duration: duration,
      key: key,
      action: action,
      onClose: () => closed.add(text),
    );
    Future<void> wait(int seconds) => tester.pump(Duration(seconds: seconds));
    List<String> shown() => [for (final t in list) t.content];

    queue.push(toast('early'));
    await wait(10);
    final unsubscribe = queue.subscribe((next) => list = next);
    expect(shown(), ['early'], reason: 'no timer ran without a listener');
    await wait(3);
    expect(list, isEmpty);

    final id = queue.push(toast('held'));
    await wait(1);
    queue.pause(id);
    queue.pause(id, ToastHold.focus);
    queue.resume(id);
    await wait(10);
    expect(list.single.paused, isTrue);
    queue.resume(id, ToastHold.focus);
    await wait(1);
    expect(shown(), ['held']);
    await wait(1);
    expect(list, isEmpty);

    queue.push(toast('endless', key: 'e', duration: double.infinity));
    await wait(60);
    expect(shown(), ['endless']);
    queue.clear();
    expect(closed, ['early', 'held', 'endless']);

    queue.push(toast('one', key: 'k', duration: 0));
    queue.push(toast('two', duration: 0));
    queue.push(toast('one again', key: 'k', duration: 0));
    expect(shown(), ['one again', 'two']);
    queue.push(toast('three', action: const ToastAction(label: 'Undo')));
    expect(shown(), ['two', 'three']);
    expect(closed, ['early', 'held', 'endless', 'one again']);
    expect(list.last.duration, toastActionMinSeconds);
    await wait(9);
    expect(shown(), ['two', 'three']);
    await wait(1);
    expect(shown(), ['two']);

    closed.clear();
    queue.clear();
    queue.dismiss('toast-1');
    expect(closed, ['two']);
    unsubscribe();
  });
}
