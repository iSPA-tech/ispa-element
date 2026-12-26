import 'package:flutter/widgets.dart';

import '../core/descriptions.dart';
import '../theme/theme.dart';

/// The room in the cells. `standard` is the `default` of the contract.
enum IDescriptionsSize { standard, middle, small }

/// One pair of a list of descriptions.
class IDescriptionsItem {
  const IDescriptionsItem({required this.label, required this.value, this.span = 1});

  final String label;
  final Widget value;

  /// How many columns the pair takes.
  final int span;
}

/// A read-only list of labels and values in a grid of columns.
///
/// Contract: packages/contracts/components/descriptions.md
class IDescriptions extends StatelessWidget {
  const IDescriptions({super.key, required this.items, this.column, this.bordered = false, this.size = IDescriptionsSize.standard});

  final List<IDescriptionsItem> items;

  /// The number of columns. Null is one on a phone, two from 576 wide and three from 768.
  final int? column;
  final bool bordered;
  final IDescriptionsSize size;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final direction = Directionality.of(context);
    final (double side, double block) = switch (size) {
      IDescriptionsSize.standard => (16, 14),
      IDescriptionsSize.middle => (16, 10),
      IDescriptionsSize.small => (12, 6),
    };
    final labelStyle = theme.text(15, color: bordered ? colors.inkMuted : colors.ink, height: 1.45);

    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final columns = column != null && column! > 0 ? column! : (width >= 768 ? 3 : (width >= 576 ? 2 : 1));
        final rows = descriptionRows(items, columns, (item) => item.span);
        // Where a pair gets too narrow for the text size, the label goes above its value.
        final least = MediaQuery.textScalerOf(context).scale(240);

        Widget line(List<({IDescriptionsItem item, int span})> row) {
          final stacked = row.any((cell) => width * cell.span / columns < least);
          if (!bordered) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 16,
              children: [
                for (final (:item, :span) in row)
                  Expanded(
                    flex: span,
                    child: MergeSemantics(
                      child: stacked
                          ? Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              spacing: 2,
                              children: [
                                Text(item.label, style: theme.text(13, color: colors.inkMuted, height: 1.45)),
                                item.value,
                              ],
                            )
                          : Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              spacing: 8,
                              children: [
                                ConstrainedBox(
                                  constraints: BoxConstraints(maxWidth: width * span / columns / 2),
                                  child: Text(
                                    item.label.isEmpty ? '' : '${item.label}:',
                                    style: theme.text(15, color: colors.inkMuted, height: 1.45),
                                  ),
                                ),
                                Expanded(child: item.value),
                              ],
                            ),
                    ),
                  ),
              ],
            );
          }
          Widget cell(Widget child) => Padding(
            padding: EdgeInsets.symmetric(horizontal: side, vertical: block),
            child: child,
          );
          Widget label(IDescriptionsItem item) => cell(Text(item.label, style: labelStyle));
          if (stacked) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final (:item, span: _) in row)
                  MergeSemantics(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        ColoredBox(color: colors.surfaceSunken, child: label(item)),
                        cell(item.value),
                      ],
                    ),
                  ),
              ],
            );
          }
          // The label takes four tenths of one column, its value the rest of the span.
          return CustomPaint(
            painter: _Cells(
              [
                for (final cell in row) ...[4, cell.span * 10 - 4],
              ],
              colors.surfaceSunken,
              colors.border,
              direction,
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final (:item, :span) in row)
                  Expanded(
                    flex: span,
                    child: MergeSemantics(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(flex: 4, child: label(item)),
                          Expanded(flex: span * 10 - 4, child: cell(item.value)),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          );
        }

        final list = Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: bordered ? 0 : (size == IDescriptionsSize.standard ? 16 : (size == IDescriptionsSize.middle ? 12 : 8)),
          children: [
            for (final (i, row) in rows.indexed)
              bordered && i > 0
                  ? DecoratedBox(
                      decoration: BoxDecoration(
                        border: Border(top: BorderSide(color: colors.border)),
                      ),
                      child: Padding(padding: const EdgeInsets.only(top: 1), child: line(row)),
                    )
                  : line(row),
          ],
        );
        return DefaultTextStyle.merge(
          style: theme.text(15, height: 1.45),
          child: !bordered
              ? list
              : Container(
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(theme.radius)),
                  foregroundDecoration: BoxDecoration(
                    border: Border.all(color: colors.border),
                    borderRadius: BorderRadius.circular(theme.radius),
                  ),
                  child: list,
                ),
        );
      },
    );
  }
}

/// The grey behind the label cells and the lines between the cells, over the whole height of a row.
class _Cells extends CustomPainter {
  const _Cells(this.flex, this.fill, this.line, this.direction);

  /// The widths of the cells, label and value in turn.
  final List<int> flex;
  final Color fill;
  final Color line;
  final TextDirection direction;

  @override
  void paint(Canvas canvas, Size size) {
    final total = flex.fold<int>(0, (sum, f) => sum + f);
    var at = 0.0;
    for (final (i, f) in flex.indexed) {
      final width = size.width * f / total;
      final left = direction == TextDirection.ltr ? at : size.width - at - width;
      if (i.isEven) canvas.drawRect(Rect.fromLTWH(left, 0, width, size.height), Paint()..color = fill);
      if (i > 0) {
        final x = direction == TextDirection.ltr ? left : left + width;
        canvas.drawRect(Rect.fromLTWH(x - 0.5, 0, 1, size.height), Paint()..color = line);
      }
      at += width;
    }
  }

  @override
  bool shouldRepaint(_Cells old) => true;
}
