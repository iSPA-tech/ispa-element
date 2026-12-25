import 'package:flutter/widgets.dart';

import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_skeleton.dart';

/// Bordered box that groups related content under an optional title bar. It takes the width of its parent.
///
/// Contract: packages/contracts/components/card.md
class ICard extends StatelessWidget {
  const ICard({
    super.key,
    this.title,
    this.extra,
    this.size = IspaDensity.standard,
    this.bordered = true,
    this.loading = false,
    this.child,
  });

  /// Cut after one line. Wrap it in a `Semantics(header: true)` when the card is a section of the page.
  final Widget? title;

  /// At the end of the title bar.
  final Widget? extra;
  final IspaDensity size;
  final bool bordered;

  /// Shows skeleton lines in place of the content.
  final bool loading;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final small = size == IspaDensity.small;
    final side = small ? 12.0 : 24.0;
    final head = title != null || extra != null;
    return Container(
      width: double.infinity,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(theme.cardRadius)),
      foregroundDecoration: bordered
          ? BoxDecoration(
              borderRadius: BorderRadius.circular(theme.cardRadius),
              border: Border.all(color: colors.border),
            )
          : null,
      child: DefaultTextStyle(
        style: theme.text(15, height: 1.5),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (head)
              Container(
                constraints: BoxConstraints(minHeight: small ? 44 : 56),
                padding: EdgeInsets.symmetric(horizontal: side, vertical: 4),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: colors.border)),
                ),
                child: LayoutBuilder(
                  builder: (context, constraints) => Row(
                    children: [
                      Expanded(
                        child: title == null
                            ? const SizedBox.shrink()
                            : DefaultTextStyle(
                                style: theme.text(small ? 15 : 17, weight: FontWeight.w600, height: 1.4),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                child: title!,
                              ),
                      ),
                      if (extra != null)
                        Padding(
                          padding: const EdgeInsetsDirectional.only(start: 16),
                          child: ConstrainedBox(
                            constraints: BoxConstraints(maxWidth: constraints.maxWidth * 0.55),
                            child: extra,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            Padding(padding: EdgeInsets.all(side), child: loading ? const ISkeleton(lines: 4) : child),
          ],
        ),
      ),
    );
  }
}
