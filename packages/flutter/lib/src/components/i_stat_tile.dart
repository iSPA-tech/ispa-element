import 'package:flutter/widgets.dart';

import '../core/stat.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';
import 'i_count.dart';
import 'i_stat_strip.dart';

/// How the number of a tile is written.
enum IStatFormat { number, currency, percent }

/// `neutral` is the `default` of the contract.
enum IStatTone { neutral, success, warning, danger, info }

/// A dashboard figure: a label, a value with a muted unit, and an optional change, small chart, meter and badge.
///
/// Contract: packages/contracts/components/stat-tile.md
class IStatTile extends StatelessWidget {
  const IStatTile({
    super.key,
    this.label = '',
    this.description,
    this.value = 0,
    this.delta,
    this.previous,
    this.reverse = false,
    this.format = IStatFormat.number,
    this.fractionDigits = 0,
    this.currency = 'VND',
    this.compact = true,
    this.suffix,
    this.meter,
    this.badge,
    this.tone = IStatTone.neutral,
    this.valueTone,
    this.loading = false,
    this.spark,
    this.sparkSlot = 1,
    this.onPressed,
    this.locale,
  });

  final String label;

  /// Small text under the value.
  final Widget? description;

  /// A number or numeric text. Other text is shown as it is.
  final Object? value;

  /// The change in percent; wins over [previous].
  final num? delta;

  /// The value of the period before, to take the change from.
  final num? previous;

  /// Lower is better: an increase gets the bad colour.
  final bool reverse;
  final IStatFormat format;
  final int fractionDigits;
  final String currency;

  /// Short from one million up; a screen reader still gets the full value.
  final bool compact;
  final String? suffix;

  /// The fill of a thin bar, 0 to 100.
  final num? meter;
  final String? badge;
  final IStatTone tone;

  /// Colours the value itself (success, warning or danger). A zero stays as it is.
  final IStatTone? valueTone;
  final bool loading;

  /// The points of a small line under the value. It is drawn when one is above zero.
  final List<num>? spark;

  /// The chart colour of the line, 1 to 5.
  final int sparkSlot;
  final VoidCallback? onPressed;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final strip = IStatStripScope.of(context);
    final language = locale ?? strip?.locale ?? IspaTheme.localeOf(context);
    final number = switch (value) {
      final num n => n,
      final String s => num.tryParse(s),
      _ => null,
    };
    final amount = number != null && number.isFinite ? number : null;
    String write(num n, bool short) =>
        formatStat(n, locale: language, format: format.name, fractionDigits: fractionDigits, currency: currency, compact: short);
    final change = statDelta(amount, delta, previous);
    final good = change == null || change == 0 ? null : (reverse ? change < 0 : change > 0);
    final alert = amount != 0 && (tone == IStatTone.warning || tone == IStatTone.danger);
    final ink = amount == 0
        ? colors.ink
        : switch (valueTone) {
            IStatTone.success => colors.successInk,
            IStatTone.warning => colors.warningInk,
            IStatTone.danger => colors.dangerInk,
            _ => colors.ink,
          };
    final percent = meter != null && meter!.isFinite ? (meter!.clamp(0, 100) / 100).toDouble() : null;

    Widget figure(BuildContext context, String text) {
      final (:main, :unit, :before) = splitStatUnit(text);
      final muted = theme.text(15, weight: FontWeight.w500, color: colors.inkMuted);
      // A long figure in a narrow cell gets smaller, it does not break.
      return FittedBox(
        fit: BoxFit.scaleDown,
        alignment: AlignmentDirectional.centerStart,
        child: Text.rich(
          TextSpan(
            children: [
              if (unit.isNotEmpty && before) TextSpan(text: unit, style: muted),
              TextSpan(text: main),
              if (unit.isNotEmpty && !before) TextSpan(text: ' $unit', style: muted),
            ],
          ),
          style: theme.text(26, weight: FontWeight.w600, color: ink, height: 1.25, tabular: true),
        ),
      );
    }

    final body = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 6,
          children: [
            if (alert)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Container(
                  width: 7,
                  height: 7,
                  decoration: BoxDecoration(color: tone == IStatTone.warning ? colors.warning : colors.danger, shape: BoxShape.circle),
                ),
              ),
            Flexible(
              child: Text(
                label,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: theme.text(13, color: colors.inkMuted, height: 1.4),
              ),
            ),
          ],
        ),
        if (loading)
          Semantics(
            label: texts('ispa.spin.loading', 'Loading'),
            child: Container(
              width: 80,
              height: 28,
              decoration: BoxDecoration(color: colors.surfaceSunken, borderRadius: BorderRadius.circular(4)),
            ),
          )
        else ...[
          if (amount == null)
            figure(context, '${value ?? '-'}')
          else
            ICount(
              value: amount,
              duration: ICountDuration.slow,
              format: (n) => write(n, compact),
              semanticLabel: write(amount, false),
              builder: figure,
            ),
          if (suffix != null || change != null)
            Wrap(
              spacing: 6,
              runSpacing: 4,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                if (change != null)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                    decoration: BoxDecoration(
                      color: good == null ? colors.surfaceSunken : (good ? colors.successSoft : colors.dangerSoft),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 2,
                      children: [
                        if (change != 0)
                          IIcon(
                            change > 0 ? IspaIcons.arrowUp : IspaIcons.arrowDown,
                            size: 12,
                            color: good! ? colors.successInk : colors.dangerInk,
                          ),
                        Flexible(
                          child: Text(
                            statDeltaText(change, language),
                            style: theme.text(
                              12,
                              weight: FontWeight.w500,
                              tabular: true,
                              color: good == null ? colors.inkMuted : (good ? colors.successInk : colors.dangerInk),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                if (suffix != null)
                  Text(
                    suffix!,
                    style: theme.text(13, weight: FontWeight.w500, color: colors.inkMuted, tabular: true),
                  ),
              ],
            ),
          if (spark != null && spark!.any((n) => n > 0))
            ExcludeSemantics(
              child: SizedBox(
                width: double.infinity,
                height: 32,
                child: CustomPaint(
                  painter: _Spark(
                    spark!,
                    [colors.chart1, colors.chart2, colors.chart3, colors.chart4, colors.chart5][(sparkSlot - 1).clamp(0, 4)],
                    Directionality.of(context),
                  ),
                ),
              ),
            ),
          if (percent != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(2),
              child: SizedBox(
                height: 4,
                width: double.infinity,
                child: ColoredBox(
                  color: colors.border,
                  child: FractionallySizedBox(
                    alignment: AlignmentDirectional.centerStart,
                    widthFactor: percent,
                    child: ColoredBox(
                      color: switch (tone) {
                        IStatTone.warning => colors.warning,
                        IStatTone.danger => colors.danger,
                        _ => colors.primary,
                      },
                    ),
                  ),
                ),
              ),
            ),
          if (badge != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(
                color: switch (tone) {
                  IStatTone.neutral => colors.surfaceSunken,
                  IStatTone.success => colors.successSoft,
                  IStatTone.warning => colors.warningSoft,
                  IStatTone.danger => colors.dangerSoft,
                  IStatTone.info => colors.infoSoft,
                },
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                badge!,
                style: theme.text(
                  12,
                  weight: FontWeight.w500,
                  color: switch (tone) {
                    IStatTone.neutral => colors.inkMuted,
                    IStatTone.success => colors.successInk,
                    IStatTone.warning => colors.warningInk,
                    IStatTone.danger => colors.dangerInk,
                    IStatTone.info => colors.infoInk,
                  },
                ),
              ),
            ),
        ],
        if (description != null)
          DefaultTextStyle.merge(
            style: theme.text(13, color: colors.inkMuted, height: 1.4),
            child: description!,
          ),
      ],
    );

    Widget card(Color fill) => Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: strip == null ? BorderRadius.circular(theme.radius) : null,
        border: strip == null ? Border.all(color: colors.border) : null,
      ),
      child: body,
    );

    return MergeSemantics(
      child: onPressed == null
          ? card(colors.surface)
          : Semantics(
              button: true,
              child: IspaPressable(
                onPressed: onPressed,
                builder: (context, state) {
                  final box = card(state.active ? colors.surfaceHover : colors.surface);
                  // Inside a strip the ring is drawn within the cell, which the strip clips.
                  return !state.focused
                      ? box
                      : DecoratedBox(
                          position: DecorationPosition.foreground,
                          decoration: BoxDecoration(
                            border: Border.all(color: colors.focus, width: 2),
                            borderRadius: strip == null ? BorderRadius.circular(theme.radius) : null,
                          ),
                          child: box,
                        );
                },
              ),
            ),
    );
  }
}

class _Spark extends CustomPainter {
  const _Spark(this.points, this.color, this.direction);

  final List<num> points;
  final Color color;
  final TextDirection direction;

  @override
  void paint(Canvas canvas, Size size) {
    final values = [for (final n in points) n.isFinite && n > 0 ? n.toDouble() : 0.0];
    if (values.length == 1) values.add(values.first);
    final top = values.reduce((a, b) => a > b ? a : b);
    final step = size.width / (values.length - 1);
    final line = Path();
    for (final (i, v) in values.indexed) {
      final x = direction == TextDirection.rtl ? size.width - i * step : i * step;
      final y = size.height - 1 - v / top * (size.height - 2);
      i == 0 ? line.moveTo(x, y) : line.lineTo(x, y);
    }
    final rtl = direction == TextDirection.rtl;
    final area = Path.from(line)
      ..lineTo(rtl ? 0 : size.width, size.height)
      ..lineTo(rtl ? size.width : 0, size.height)
      ..close();
    canvas
      ..drawPath(area, Paint()..color = color.withValues(alpha: 0.12))
      ..drawPath(
        line,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..strokeJoin = StrokeJoin.round
          ..strokeCap = StrokeCap.round
          ..color = color,
      );
  }

  @override
  bool shouldRepaint(_Spark old) => old.points != points || old.color != color || old.direction != direction;
}
