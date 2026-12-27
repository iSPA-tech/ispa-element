import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';
import 'i_button.dart';

/// The average score, the number of reviews and a bar for each star level. With [filterable] a row picks its level as a filter.
///
/// Contract: packages/contracts/components/rating-summary.md
class IRatingSummary extends StatelessWidget {
  const IRatingSummary({
    super.key,
    required this.average,
    required this.count,
    this.distribution = const {},
    this.max = 5,
    this.filterable = false,
    this.value,
    this.onChanged,
    this.locale,
  });

  final num average;
  final num count;

  /// The number of reviews of each star level. A missing level counts as 0.
  final Map<int, num> distribution;

  /// The best score, which is the number of stars.
  final int max;
  final bool filterable;

  /// The picked star level, or null.
  final int? value;

  /// Null disables the rows of a [filterable] one.
  final ValueChanged<int?>? onChanged;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final language = locale ?? IspaTheme.localeOf(context);
    final scaler = MediaQuery.textScalerOf(context);
    final total = count.isFinite && count > 0 ? count : 0;
    final best = max > 0 ? max : 5;
    final score = average.isFinite ? average.clamp(0, best) : 0;
    String write(num n) => formatNumber(n, locale: language);

    Widget star(int i) {
      final fill = score >= i + 1 ? 1.0 : (score >= i + 0.5 ? 0.5 : 0.0);
      return Stack(
        children: [
          IIcon(IspaIcons.star, size: 18, color: colors.borderStrong),
          if (fill > 0)
            ClipRect(
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                widthFactor: fill,
                child: IIcon(IspaIcons.star, size: 18, color: colors.bandWait),
              ),
            ),
        ],
      );
    }

    Widget row(int level) {
      final n = distribution[level];
      final reviews = n != null && n.isFinite && n > 0 ? n : 0;
      final share = total > 0 ? (reviews / total).clamp(0, 1).toDouble() : 0.0;
      final picked = filterable && value == level;
      final line = Row(
        spacing: 12,
        children: [
          SizedBox(
            width: scaler.scale(58),
            child: Text(
              level == 1
                  ? texts('ispa.rating-summary.star', '{n} star', {'n': write(level)})
                  : texts('ispa.rating-summary.stars', '{n} stars', {'n': write(level)}),
              style: theme.text(14, color: picked ? colors.ink : colors.inkMuted),
            ),
          ),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: SizedBox(
                height: 8,
                child: ColoredBox(
                  // In the dark the sunken colour is that of the page, and the track would not show.
                  color: theme.isDark ? (picked ? colors.borderStrong : colors.border) : (picked ? colors.border : colors.surfaceSunken),
                  child: FractionallySizedBox(
                    alignment: AlignmentDirectional.centerStart,
                    widthFactor: share,
                    child: ColoredBox(color: colors.bandWait),
                  ),
                ),
              ),
            ),
          ),
          SizedBox(
            width: scaler.scale(36),
            child: Text(
              write(reviews),
              textAlign: TextAlign.end,
              style: theme.text(14, color: colors.inkMuted, tabular: true),
            ),
          ),
        ],
      );
      if (!filterable) {
        return MergeSemantics(
          child: Padding(padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2), child: line),
        );
      }
      final press = onChanged == null ? null : () => onChanged!(picked ? null : level);
      return MergeSemantics(
        child: Semantics(
          button: true,
          enabled: press != null,
          selected: picked,
          child: IspaPressable(
            onPressed: press,
            enabled: press != null,
            builder: (context, state) => IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              gap: 0,
              child: Container(
                constraints: BoxConstraints(minHeight: theme.tapTarget),
                alignment: Alignment.center,
                padding: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  color: picked
                      ? (theme.isDark ? colors.surfaceHover : colors.surfaceSunken)
                      : (state.active ? colors.surfaceHover : const Color(0x00000000)),
                  borderRadius: BorderRadius.circular(theme.radius),
                ),
                child: line,
              ),
            ),
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 12,
      children: [
        MergeSemantics(
          child: Wrap(
            spacing: 16,
            runSpacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              // The stars say the score.
              ExcludeSemantics(
                child: Text(
                  formatNumber(score, locale: language, minimumFractionDigits: 1, maximumFractionDigits: 1),
                  style: theme.text(36, weight: FontWeight.w600, tabular: true, height: 1.2),
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                spacing: 4,
                children: [
                  Semantics(
                    image: true,
                    label: texts('ispa.rate.value', '{value} of {count} stars', {'value': write(score), 'count': best}),
                    child: Wrap(spacing: 2, children: [for (var i = 0; i < best; i++) star(i)]),
                  ),
                  Text(
                    total == 1
                        ? texts('ispa.rating-summary.review', '{count} review', {'count': write(total)})
                        : texts('ispa.rating-summary.reviews', '{count} reviews', {'count': write(total)}),
                    style: theme.text(15, color: colors.inkMuted),
                  ),
                ],
              ),
            ],
          ),
        ),
        Column(spacing: filterable ? 0 : 4, children: [for (var level = 5; level >= 1; level--) row(level)]),
        if (filterable && value != null && onChanged != null)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: IButton(
              variant: IButtonVariant.link,
              onPressed: () => onChanged!(null),
              child: Text(texts('ispa.rating-summary.clear', 'Clear filter')),
            ),
          ),
      ],
    );
  }
}
