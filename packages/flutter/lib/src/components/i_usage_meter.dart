import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/icon.dart';
import '../theme/theme.dart';

/// The colour of one part of a usage meter.
enum IUsageMeterColor { primary, info, success, warning, danger, neutral }

/// One part of the bar.
class IUsageMeterSegment {
  const IUsageMeterSegment(this.label, this.value, {this.color});

  final String label;
  final num value;

  /// Null follows the state of the meter: primary, then warning, then danger.
  final IUsageMeterColor? color;
}

/// One bar split into labelled parts that shows how much of a limit is used, with a legend and a warning in words.
///
/// Contract: packages/contracts/components/usage-meter.md
class IUsageMeter extends StatelessWidget {
  const IUsageMeter({super.key, required this.segments, this.max = 100, this.unit = '', this.warnAt = 0.8, this.label, this.locale});

  final List<IUsageMeterSegment> segments;

  /// The limit.
  final num max;

  /// Written after the numbers, such as `GB`.
  final String unit;

  /// The share of [max] from which the meter warns, 0 to 1.
  final double warnAt;
  final String? label;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final language = locale ?? IspaTheme.localeOf(context);
    final values = [for (final s in segments) s.value.isFinite && s.value > 0 ? s.value : 0];
    final total = values.fold<num>(0, (sum, n) => sum + n);
    final limit = max.isFinite && max > 0 ? max : 0;
    final threshold = warnAt.isFinite ? warnAt.clamp(0, 1) : 0.8;
    // Past the limit the shares are taken from the total, so the bar never runs past its end.
    final base = math.max(limit, total);
    final full = total > 0 && (limit <= 0 || total >= limit);
    final near = !full && total > 0 && total / limit >= threshold;

    String write(num n) => '${formatNumber(n, locale: language)}${unit.isEmpty ? '' : ' $unit'}';
    final used = texts('ispa.usage-meter.used', '{used} of {max} used', {'used': write(total), 'max': write(limit)});
    final note = full
        ? texts('ispa.usage-meter.full', 'Limit reached')
        : (near ? texts('ispa.usage-meter.warning', 'Almost at the limit') : null);
    Color colorOf(IUsageMeterColor? color) => switch (color) {
      IUsageMeterColor.primary => colors.primary,
      IUsageMeterColor.info => colors.info,
      IUsageMeterColor.success => colors.success,
      IUsageMeterColor.warning => colors.warning,
      IUsageMeterColor.danger => colors.danger,
      IUsageMeterColor.neutral => colors.borderStrong,
      null => full ? colors.danger : (near ? colors.warning : colors.primary),
    };
    int flex(num n) => base > 0 ? (n / base * 10000).round() : 0;
    final rest = 10000 - values.fold<int>(0, (sum, n) => sum + flex(n));
    final title = label == null ? null : Text(label!, style: theme.text(15, weight: FontWeight.w500, height: 1.4));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 8,
      children: [
        // The title row and the bar are one stop: the name, and the used amount as its value.
        Semantics(
          container: true,
          label: label,
          value: note == null ? used : '$used. $note',
          child: ExcludeSemantics(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  spacing: 16,
                  runSpacing: 4,
                  children: [
                    ?title,
                    Text(used, style: theme.text(15, color: colors.inkMuted, height: 1.4, tabular: true)),
                  ],
                ),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: SizedBox(
                    height: 8,
                    child: ColoredBox(
                      // In the dark the sunken colour is that of the page, and the track would not show.
                      color: theme.isDark ? colors.border : colors.surfaceSunken,
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: 1,
                        children: [
                          for (final (i, s) in segments.indexed)
                            if (flex(values[i]) > 0)
                              Expanded(
                                flex: flex(values[i]),
                                child: ColoredBox(color: colorOf(s.color)),
                              ),
                          if (rest > 0) Spacer(flex: rest),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (segments.isNotEmpty)
          Wrap(
            spacing: 16,
            runSpacing: 4,
            children: [
              for (final (i, s) in segments.indexed)
                MergeSemantics(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 6,
                    children: [
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(color: colorOf(s.color), shape: BoxShape.circle),
                      ),
                      Flexible(
                        child: Text.rich(
                          TextSpan(
                            text: '${s.label} ',
                            style: TextStyle(color: colors.inkMuted),
                            children: [
                              TextSpan(
                                text: write(values[i]),
                                style: TextStyle(color: colors.ink),
                              ),
                            ],
                          ),
                          style: theme.text(15, height: 1.4, tabular: true),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        if (note != null)
          MergeSemantics(
            child: Row(
              spacing: 6,
              children: [
                IIcon(IspaIcons.status(full ? 'danger' : 'warning'), size: 16, color: full ? colors.dangerInk : colors.warningInk),
                Flexible(
                  child: Text(
                    note,
                    style: theme.text(15, weight: FontWeight.w500, height: 1.4, color: full ? colors.dangerInk : colors.warningInk),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
