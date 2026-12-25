import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';

/// The mark between two crumbs.
enum IBreadcrumbSeparator { chevron, slash }

/// One page of a trail.
class ICrumb {
  const ICrumb(this.label, {this.onPressed});

  final String label;

  /// Null is plain text, such as a category without a page.
  final VoidCallback? onPressed;
}

/// The trail from the home page to the current page. The last crumb is the current one.
///
/// Contract: packages/contracts/components/breadcrumb.md
class IBreadcrumb extends StatelessWidget {
  const IBreadcrumb({super.key, required this.items, this.separator = IBreadcrumbSeparator.chevron, this.label});

  final List<ICrumb> items;
  final IBreadcrumbSeparator separator;

  /// The name of the navigation for a screen reader.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;

    Widget crumb(int i) {
      final item = items[i];
      final last = i == items.length - 1;
      final press = last ? null : item.onPressed;
      Widget text(Color color, {FontWeight weight = FontWeight.w400}) => ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 256),
        child: Text(
          item.label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: theme.text(15, color: color, weight: weight, height: 1.4),
        ),
      );
      if (press == null) {
        return Semantics(
          container: true,
          selected: last ? true : null,
          child: text(last ? colors.ink : colors.inkMuted, weight: last ? FontWeight.w500 : FontWeight.w400),
        );
      }
      return MergeSemantics(
        child: Semantics(
          link: true,
          child: IspaPressable(
            onPressed: press,
            builder: (context, state) =>
                IspaFocusRing(visible: state.focused, radius: 4, child: text(state.active ? colors.ink : colors.inkMuted)),
          ),
        ),
      );
    }

    final mark = ExcludeSemantics(
      child: separator == IBreadcrumbSeparator.slash
          ? Text('/', style: theme.text(15, color: colors.inkMuted))
          : IIcon(rtl ? IspaIcons.chevronLeft : IspaIcons.chevronRight, size: 16, color: colors.inkFaint),
    );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label ?? texts('ispa.breadcrumb.label', 'Breadcrumb'),
      child: Wrap(
        spacing: 8,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          for (var i = 0; i < items.length; i++)
            ConstrainedBox(
              // The height of a link, so that a line with text alone is as tall.
              constraints: BoxConstraints(minHeight: theme.tapTarget),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 8,
                children: [
                  Flexible(child: crumb(i)),
                  if (i < items.length - 1) mark,
                ],
              ),
            ),
        ],
      ),
    );
  }
}
