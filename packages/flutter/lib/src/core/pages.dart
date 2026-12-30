// The arithmetic of a pagination.

/// One place in the row of page buttons.
sealed class PageSlot {
  const PageSlot();
}

/// The button of a page.
final class PageNumber extends PageSlot {
  /// The button of [page], counted from 1.
  const PageNumber(this.page);

  /// The page, counted from 1.
  final int page;

  @override
  bool operator ==(Object other) => other is PageNumber && other.page == page;

  @override
  int get hashCode => page.hashCode;

  @override
  String toString() => '$page';
}

/// The jump back over pages that are left out.
final class PrevJump extends PageSlot {
  /// All previous jumps are one value.
  const PrevJump();

  @override
  String toString() => 'prev';
}

/// The jump forward over pages that are left out.
final class NextJump extends PageSlot {
  /// All next jumps are one value.
  const NextJump();

  @override
  String toString() => 'next';
}

/// The slots a pagination shows: up to seven pages (five with [less]) all of them, else the ends, the pages around [current] and jumps.
List<PageSlot> pageWindow(int current, int pages, bool less) {
  final buffer = less ? 1 : 2;
  List<PageSlot> range(int from, int to) => [for (var page = from; page <= to; page++) PageNumber(page)];
  if (pages <= 3 + buffer * 2) return range(1, pages);
  var left = current - buffer < 1 ? 1 : current - buffer;
  var right = current + buffer > pages ? pages : current + buffer;
  if (current - 1 <= buffer) right = 1 + buffer * 2;
  if (pages - current <= buffer) left = pages - buffer * 2;
  final out = range(left, right);
  if (current - 1 >= buffer * 2 && current != 3) out.insert(0, const PrevJump());
  if (pages - current >= buffer * 2 && current != pages - 2) out.add(const NextJump());
  if (left != 1) out.insert(0, const PageNumber(1));
  if (right != pages) out.add(PageNumber(pages));
  return out;
}

/// The page count for a page size: 0 when there are no items.
int pageCount(int total, int size) => size > 0 ? ((total - 1) / size).floor() + 1 : 0;

/// The page after a new page size, never past the last one: the page of the first item on screen with [keepItem], else the same number.
int pageAfterResize(int page, int size, int next, int total, {required bool keepItem}) {
  final last = pageCount(total, next);
  final kept = keepItem ? ((page - 1) * size) ~/ next + 1 : page;
  return kept > last ? (last < 1 ? 1 : last) : kept;
}

/// The first and last item number of a page.
({int first, int last}) pageRange(int current, int size, int total) =>
    (first: total == 0 ? 0 : (current - 1) * size + 1, last: current * size < total ? current * size : total);
