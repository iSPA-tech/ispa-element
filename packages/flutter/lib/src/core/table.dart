// Sorting and paging of table records.

/// The sort orders; no sorting is null.
enum SortOrder { ascend, descend }

/// The order after a header click: the [directions] in turn, then none.
SortOrder? nextSortOrder(SortOrder? current, [List<SortOrder?> directions = const [SortOrder.ascend, SortOrder.descend]]) {
  final cycle = [...directions, null];
  return cycle[(cycle.indexOf(current) + 1) % cycle.length];
}

/// The records sorted by [compare], equal ones kept in their order; without a compare or an order they come back as given.
List<T> sortRecords<T>(List<T> records, int Function(T a, T b)? compare, SortOrder? order) {
  if (compare == null || order == null) return records;
  final sign = order == SortOrder.descend ? -1 : 1;
  // List.sort is not stable, so the position breaks ties.
  final indexed = records.indexed.toList()
    ..sort((a, b) {
      final result = compare(a.$2, b.$2).sign * sign;
      return result != 0 ? result : a.$1 - b.$1;
    });
  return [for (final entry in indexed) entry.$2];
}

/// Which page of a table shows.
class PageState {
  /// [total] is the count on the server, when it pages.
  const PageState({required this.current, required this.pageSize, this.total});

  /// The page, counted from 1.
  final int current;

  /// Records on a page; 0 does not page.
  final int pageSize;

  /// All records there are.
  final int? total;
}

/// The records of the current page; a server page (fewer records than the total) is kept unless it is longer than a page.
List<T> pageRecords<T>(List<T> records, PageState? page) {
  if (page == null || page.pageSize == 0) return records;
  final start = (page.current - 1) * page.pageSize;
  if (records.length < (page.total ?? records.length) && records.length <= page.pageSize) return records;
  // As Array.slice does: a negative bound counts from the end, and nothing is out of range.
  int bound(int i) => (i < 0 ? records.length + i : i).clamp(0, records.length);
  final from = bound(start);
  final to = bound(start + page.pageSize);
  return records.sublist(from, to < from ? from : to);
}
