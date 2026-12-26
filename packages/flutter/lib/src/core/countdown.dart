// The parts of a countdown.

/// The units of a countdown, largest first.
enum CountdownUnit { days, hours, minutes, seconds }

const Map<CountdownUnit, int> _seconds = {
  CountdownUnit.days: 86400,
  CountdownUnit.hours: 3600,
  CountdownUnit.minutes: 60,
  CountdownUnit.seconds: 1,
};

/// The time from [now] to [target] (epoch ms) in the listed units; the largest listed one takes the remainder.
/// A target that is now, past or not finite is `done` with every part 0.
({bool done, Map<CountdownUnit, int> parts}) countdownParts(num target, num now, List<CountdownUnit> units) {
  final listed = CountdownUnit.values.where(units.contains);
  if (!target.isFinite || !now.isFinite || target <= now) return (done: true, parts: {for (final unit in listed) unit: 0});
  var left = ((target - now) / 1000).floor();
  final parts = <CountdownUnit, int>{};
  for (final unit in listed) {
    final n = left ~/ _seconds[unit]!;
    parts[unit] = n;
    left -= n * _seconds[unit]!;
  }
  return (done: false, parts: parts);
}

/// The parts in words for a screen reader: the non-zero ones, or the smallest listed one; seconds only when alone.
String countdownWords(Map<CountdownUnit, int> parts, {required String Function(CountdownUnit unit, int n) word}) {
  var listed = CountdownUnit.values.where(parts.containsKey).toList();
  // The text is read once a minute, so seconds beside a larger unit would be stale.
  if (listed.length > 1) listed.remove(CountdownUnit.seconds);
  var shown = listed.where((unit) => parts[unit]! > 0).toList();
  if (shown.isEmpty && listed.isNotEmpty) shown = [listed.last];
  return shown.map((unit) => word(unit, parts[unit]!)).join(', ');
}
