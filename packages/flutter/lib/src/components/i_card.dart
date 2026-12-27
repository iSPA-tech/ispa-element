import 'package:flutter/widgets.dart';

import '../foundation/ends.dart';
import '../foundation/pressable.dart';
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
    this.padding,
    this.color,
    this.onPressed,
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

  /// Around [child], in place of the 24 pixels of a standard card and the 12 of a small one.
  final EdgeInsetsGeometry? padding;

  /// In place of the surface of the theme. The texts keep their colours, so choose one that they can be read on.
  final Color? color;

  /// Makes the whole card one button. A button inside it still gets its own press.
  final VoidCallback? onPressed;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final small = size == IspaDensity.small;
    final side = small ? 12.0 : 24.0;
    final head = title != null || extra != null;
    final fill = color ?? colors.surface;
    Widget card({bool active = false}) => Container(
      width: double.infinity,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: active ? (color == null ? colors.surfaceHover : Color.alphaBlend(colors.ink.withAlpha(12), fill)) : fill,
        borderRadius: BorderRadius.circular(theme.cardRadius),
      ),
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
                child: IspaEnds(
                  start: title == null
                      ? const SizedBox.shrink()
                      : DefaultTextStyle(
                          style: theme.text(small ? 15 : 17, weight: FontWeight.w600, height: 1.4),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          child: title!,
                        ),
                  end: extra,
                ),
              ),
            Padding(padding: padding ?? EdgeInsets.all(side), child: loading ? const ISkeleton(lines: 4) : child),
          ],
        ),
      ),
    );
    if (onPressed == null) return card();
    return Semantics(
      container: true,
      button: true,
      child: IspaPressable(
        onPressed: onPressed,
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: theme.cardRadius,
          child: card(active: state.active),
        ),
      ),
    );
  }
}
