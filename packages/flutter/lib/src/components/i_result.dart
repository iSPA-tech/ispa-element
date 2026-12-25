import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../theme/theme.dart';

/// What happened. [notFound], [forbidden] and [serverError] are the `404`, `403` and `500` of the contract.
enum IResultStatus { success, error, info, warning, notFound, forbidden, serverError }

/// Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
///
/// Contract: packages/contracts/components/result.md
class IResult extends StatelessWidget {
  const IResult({super.key, this.status = IResultStatus.info, this.title, this.subTitle, this.icon, this.extra, this.child});

  final IResultStatus status;

  /// The outcome, read as a heading.
  final Widget? title;

  /// One line of explanation.
  final Widget? subTitle;

  /// In place of the status icon.
  final Widget? icon;

  /// The next actions, under the text.
  final Widget? extra;

  /// More detail, in a sunken block.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final (String tone, Color color) = switch (status) {
      IResultStatus.success => ('success', colors.success),
      IResultStatus.error || IResultStatus.serverError => ('danger', colors.danger),
      IResultStatus.warning || IResultStatus.notFound || IResultStatus.forbidden => ('warning', colors.warning),
      IResultStatus.info => ('info', colors.info),
    };
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: IconTheme(
              // The dark theme needs the lighter ink colour to stand out from the page.
              data: IconThemeData(size: 64, color: theme.isDark && tone == 'info' ? colors.infoInk : color),
              child: icon ?? IIcon(IspaIcons.status(tone)),
            ),
          ),
          if (title != null)
            Semantics(
              header: true,
              child: DefaultTextStyle(
                style: theme.text(24, weight: FontWeight.w600, height: 1.3),
                textAlign: TextAlign.center,
                child: title!,
              ),
            ),
          if (subTitle != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: DefaultTextStyle(
                style: theme.text(15, color: colors.inkMuted, height: 1.5),
                textAlign: TextAlign.center,
                child: subTitle!,
              ),
            ),
          if (extra != null) Padding(padding: const EdgeInsets.only(top: 24), child: extra),
          if (child != null)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(top: 24),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: colors.surfaceSunken,
                borderRadius: BorderRadius.circular(theme.radius),
                border: Border.all(color: colors.border),
              ),
              child: DefaultTextStyle(style: theme.text(15, height: 1.5), child: child!),
            ),
        ],
      ),
    );
  }
}
