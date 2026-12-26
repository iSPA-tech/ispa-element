// The rows of a descriptions table.

/// The rows for [column] columns: an item that does not fit starts a new row, and the last item of a row fills it.
/// A span of 1 or none counts as not asked.
List<List<({T item, int span})>> descriptionRows<T>(List<T> items, int column, int? Function(T item) spanOf) {
  final rows = <List<({T item, int span})>>[];
  var row = <({T item, int span})>[];
  var rest = column;
  for (final (index, item) in items.indexed) {
    final given = spanOf(item);
    final asked = given != null && given > 1 ? given : null;
    final last = index == items.length - 1;
    if (!last && (asked ?? 1) < rest) {
      rest -= asked ?? 1;
      row.add((item: item, span: asked ?? 1));
      continue;
    }
    final span = asked ?? (last ? rest : 1);
    row.add((item: item, span: span < rest ? span : rest));
    rows.add(row);
    row = [];
    rest = column;
  }
  return rows;
}
