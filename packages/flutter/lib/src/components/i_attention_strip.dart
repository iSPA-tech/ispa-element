import 'dart:ui' show SemanticsRole;

import 'package:flutter/widgets.dart';

import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

enum IAttentionTone { warning, danger }

/// One row of an [IAttentionStrip].
class IAttentionItem {
  const IAttentionItem({
    required this.key,
    required this.count,
    this.label,
    this.description,
    this.action,
    this.tone = IAttentionTone.warning,
    this.primary = false,
    this.disabled = false,
    this.onPressed,
  });

  /// A stable name. It is also the end of the translation key of the label.
  final String key;

  /// A number, or `true` for a yes or no condition, shown as "!". A row with 0 or `false` is not shown.
  final Object count;

  /// Without one, the words of [key].
  final String? label;

  /// What happens if this is left.
  final String? description;

  /// The text of the button.
  final String? action;
  final IAttentionTone tone;

  /// A filled button.
  final bool primary;
  final bool disabled;

  /// Where the row is handled. Without it the row has no button, unless [disabled].
  final VoidCallback? onPressed;

  num get _weight => switch (count) {
    true => 1,
    final num n => n,
    _ => 0,
  };
}

/// Panel that lists what needs the operator, one row per item with a count, a label and a button. Without such rows it draws nothing.
///
/// Contract: packages/contracts/components/attention-strip.md
class IAttentionStrip extends StatelessWidget {
  const IAttentionStrip({super.key, required this.items, this.max = 6, this.title});

  final List<IAttentionItem> items;

  /// The most rows shown.
  final int max;
  final String? title;

  @override
  Widget build(BuildContext context) {
    // Danger first, then by count, and equal rows keep their order.
    final waiting = items.indexed.where((e) => e.$2._weight > 0).toList()
      ..sort((a, b) {
        final tone = b.$2.tone.index - a.$2.tone.index;
        if (tone != 0) return tone;
        final weight = b.$2._weight.compareTo(a.$2._weight);
        return weight != 0 ? weight : a.$1 - b.$1;
      });
    final rows = [for (final (_, item) in waiting.take(max < 0 ? 0 : max)) item];
    if (rows.isEmpty) return const SizedBox.shrink();

    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final scale = MediaQuery.textScalerOf(context).scale(1);
    Widget chip(String text, Color fill, Color ink, {required double side, required double radius}) => Container(
      constraints: BoxConstraints(minWidth: side, minHeight: side),
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(radius)),
      child: Center(
        widthFactor: 1,
        heightFactor: 1,
        child: Text(
          text,
          style: theme.text(side >= 28 ? 15 : 13, weight: FontWeight.w600, color: ink, height: 1.2, tabular: true),
        ),
      ),
    );

    Widget row(IAttentionItem item) {
      final danger = item.tone == IAttentionTone.danger;
      final words = item.key.replaceAll(RegExp('[_.-]+'), ' ').trim();
      final label =
          item.label ?? texts('text.dashboard.attention.${item.key}', words.isEmpty ? words : words[0].toUpperCase() + words.substring(1));
      final summary = MergeSemantics(
        child: Row(
          spacing: 12,
          children: [
            chip(
              item.count == true ? '!' : '${item.count}',
              danger ? colors.dangerSoft : colors.warningSoft,
              danger ? colors.dangerInk : colors.warningInk,
              side: 28,
              radius: 8,
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label, style: theme.text(15, weight: FontWeight.w500, height: 1.4)),
                  if (item.description case final description?)
                    Text(description, style: theme.text(13, color: colors.inkMuted, height: 1.5)),
                ],
              ),
            ),
          ],
        ),
      );
      final button = item.onPressed == null && !item.disabled
          ? null
          : IButton(
              size: IspaSize.sm,
              variant: item.primary ? IButtonVariant.primary : IButtonVariant.neutral,
              onPressed: item.disabled ? null : item.onPressed,
              child: Text(item.action ?? texts('text.dashboard.attention.open', 'Handle')),
            );
      return Semantics(
        role: SemanticsRole.listItem,
        container: true,
        explicitChildNodes: true,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: LayoutBuilder(
            builder: (context, constraints) {
              if (button == null) return summary;
              // With little room for the text the button goes under it.
              if (constraints.maxWidth / scale < 280) {
                return Column(crossAxisAlignment: CrossAxisAlignment.end, children: [summary, button]);
              }
              return Row(
                spacing: 12,
                children: [
                  Expanded(child: summary),
                  ConstrainedBox(
                    constraints: BoxConstraints(maxWidth: constraints.maxWidth * 0.4),
                    child: button,
                  ),
                ],
              );
            },
          ),
        ),
      );
    }

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(theme.cardRadius)),
      foregroundDecoration: BoxDecoration(
        borderRadius: BorderRadius.circular(theme.cardRadius),
        border: Border.all(color: colors.border),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: colors.border)),
            ),
            child: Row(
              spacing: 8,
              children: [
                Flexible(
                  child: Semantics(
                    header: true,
                    child: Text(
                      title ?? texts('text.dashboard.attention.title', 'Needs attention'),
                      style: theme.text(15, weight: FontWeight.w600),
                    ),
                  ),
                ),
                chip('${rows.length}', colors.warningSoft, colors.warningInk, side: 26, radius: 999),
              ],
            ),
          ),
          Semantics(
            role: SemanticsRole.list,
            container: true,
            explicitChildNodes: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (var i = 0; i < rows.length; i++)
                  DecoratedBox(
                    decoration: BoxDecoration(
                      border: i == 0 ? null : Border(top: BorderSide(color: colors.border)),
                    ),
                    child: row(rows[i]),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
