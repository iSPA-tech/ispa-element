import 'package:flutter/widgets.dart';

import '../foundation/ends.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';

/// Rows that belong together in one box, with lines between them: the settings of an app, a few records, the answers to a question.
///
/// It builds every row. Give a long list to a `ListView.builder` with [IListItem]s of its own.
///
/// Contract: packages/contracts/components/list.md
class IList extends StatelessWidget {
  const IList({super.key, this.title, this.action, this.bordered = true, this.split = true, this.label, required this.children});

  /// What the rows have in common, above the box.
  final String? title;

  /// At the end of the title, such as a small button.
  final Widget? action;

  /// The box around the rows. False puts them on what is behind.
  final bool bordered;

  /// The lines between the rows.
  final bool split;

  /// The name for a screen reader, for a list without a [title].
  final String? label;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final line = BoxDecoration(
      border: Border(top: BorderSide(color: colors.border)),
    );
    Widget rows = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [for (final (i, child) in children.indexed) split && i > 0 ? DecoratedBox(decoration: line, child: child) : child],
    );
    if (bordered) {
      final radius = BorderRadius.circular(theme.cardRadius);
      rows = Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(color: colors.surface, borderRadius: radius),
        foregroundDecoration: BoxDecoration(
          borderRadius: radius,
          border: Border.all(color: colors.border),
        ),
        child: rows,
      );
    }
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: title == null ? label : null,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null || action != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: IspaEnds(
                start: title == null
                    ? const SizedBox.shrink()
                    : Semantics(
                        header: true,
                        child: Text(title!, style: theme.text(17, weight: FontWeight.w600, height: 1.4)),
                      ),
                end: action,
              ),
            ),
          rows,
        ],
      ),
    );
  }
}

/// One row: a mark, a title over a description, and what stands at the end. Its height follows the text.
///
/// With [onPressed] the whole row is one button. With [selected] it is one answer of several, with a check mark on the chosen one.
///
/// Contract: packages/contracts/components/list-item.md
class IListItem extends StatelessWidget {
  const IListItem({
    super.key,
    this.leading,
    required this.title,
    this.tag,
    this.description,
    this.descriptionLines,
    this.child,
    this.trailing,
    this.selected,
    this.danger = false,
    this.onPressed,
  });

  /// An icon, an avatar or a picture.
  final Widget? leading;
  final String title;

  /// Behind the title, or under it when both do not fit in one line.
  final Widget? tag;
  final String? description;

  /// Cuts a long description. Leave it out when the whole text is nowhere else.
  final int? descriptionLines;

  /// Under the texts.
  final Widget? child;

  /// At the end, in place of the arrow of a row that can be pressed: a value, a switch, a small button. It takes at most 55% of the row.
  final Widget? trailing;

  /// Null is a plain row. True and false make it one choice of a group; without an [onPressed] that choice is not available.
  final bool? selected;

  /// The action of the row cannot be undone.
  final bool danger;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final choice = selected != null;
    final live = onPressed != null;
    final ink = danger ? colors.dangerInk : (choice && !live ? colors.inkFaint : colors.ink);
    final name = Text(
      title,
      style: theme.text(16, weight: FontWeight.w600, height: 1.4, color: ink),
    );
    final texts = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        tag == null ? name : Wrap(spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [name, tag!]),
        if (description != null)
          Text(
            description!,
            maxLines: descriptionLines,
            overflow: descriptionLines == null ? null : TextOverflow.ellipsis,
            style: theme.text(14, height: 1.45, color: choice && !live ? colors.inkFaint : colors.inkMuted),
          ),
        ?child,
      ],
    );
    final end =
        trailing ??
        (choice
            // The place stays, so the text does not move when the choice does.
            ? SizedBox.square(dimension: 20, child: selected! ? IIcon(IspaIcons.check, size: 20, color: colors.primaryInk) : null)
            : live
            ? IIcon(
                Directionality.of(context) == TextDirection.rtl ? IspaIcons.chevronLeft : IspaIcons.chevronRight,
                size: 20,
                color: colors.inkFaint,
              )
            : null);
    Widget row(Color? fill) => Container(
      width: double.infinity,
      constraints: const BoxConstraints(minHeight: 56),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      color: fill,
      child: Row(
        children: [
          if (leading != null) ...[
            IconTheme.merge(
              data: IconThemeData(color: danger ? colors.dangerInk : colors.inkMuted, size: 22),
              child: leading!,
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: IspaEnds(
              start: texts,
              end: end == null
                  ? null
                  : DefaultTextStyle(
                      style: theme.text(15, height: 1.4, color: colors.inkMuted),
                      textAlign: TextAlign.end,
                      child: end,
                    ),
            ),
          ),
        ],
      ),
    );
    return Semantics(
      container: true,
      button: live && !choice ? true : null,
      inMutuallyExclusiveGroup: choice ? true : null,
      checked: selected,
      selected: ispaChosen(selected),
      enabled: live || choice ? live : null,
      child: live
          ? IspaPressable(
              onPressed: onPressed,
              builder: (context, state) => IspaFocusRing(
                visible: state.focused,
                radius: theme.radius,
                gap: -4,
                child: row(state.active ? colors.surfaceHover : null),
              ),
            )
          : row(null),
    );
  }
}
