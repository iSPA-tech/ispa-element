import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import 'i_count.dart';

/// A number with a title, formatted for the locale, with an optional prefix and suffix. It counts to a new value.
///
/// Contract: packages/contracts/components/statistic.md
class IStatistic extends StatelessWidget {
  const IStatistic({super.key, this.title, this.value = 0, this.precision, this.prefix, this.suffix, this.valueStyle, this.locale});

  final Widget? title;

  /// A number, or numeric text, is formatted. Any other text is shown as it is.
  final Object? value;

  /// The number of decimals.
  final int? precision;
  final Widget? prefix;
  final Widget? suffix;
  final TextStyle? valueStyle;
  final String? locale;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final number = switch (value) {
      final num n => n,
      final String s => num.tryParse(s),
      _ => null,
    };
    final style = theme.text(26, weight: FontWeight.w600, height: 1.3, tabular: true).merge(valueStyle);
    return MergeSemantics(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 4,
        children: [
          if (title != null)
            DefaultTextStyle.merge(
              style: theme.text(15, color: theme.colors.inkMuted, height: 1.4),
              child: title!,
            ),
          DefaultTextStyle.merge(
            style: style,
            child: IconTheme.merge(
              data: IconThemeData(size: 20, color: style.color),
              child: Wrap(
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 4,
                children: [
                  ?prefix,
                  number != null && number.isFinite ? ICount(value: number, precision: precision, locale: locale) : Text('${value ?? ''}'),
                  if (suffix != null)
                    DefaultTextStyle.merge(
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
                      child: suffix!,
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
