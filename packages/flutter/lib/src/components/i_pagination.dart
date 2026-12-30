import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/pages.dart';
import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';
import 'i_input.dart';

/// What an [IPagination] keeps when the number of items on a page changes.
enum IPaginationKeep {
  /// The first item on screen: the page is the one that holds it.
  item,

  /// The number of the page, while that page exists.
  page,
}

/// Page numbers with previous and next buttons, an optional page size list and an optional total text. Where the numbers do not fit, it
/// shows previous, "page / pages" and next.
///
/// Contract: packages/contracts/components/pagination.md
class IPagination extends StatefulWidget {
  const IPagination({
    super.key,
    required this.current,
    required this.total,
    this.pageSize = 10,
    this.onChanged,
    this.onPageSizeChanged,
    this.showSizeChanger,
    this.pageSizeOptions = const [10, 20, 50, 100],
    this.keepOnResize = IPaginationKeep.page,
    this.showTotal,
    this.showLessItems = false,
    this.simple = false,
    this.size = IspaSize.base,
    this.disabled = false,
  });

  /// The page on screen, from 1. A page past the end shows the last one.
  final int current;

  /// The number of items.
  final int total;
  final int pageSize;

  /// Another page was chosen, or a new page size moved the page. Null disables the control.
  final ValueChanged<int>? onChanged;

  /// Without it there is no page size list. When the new size moves the page, [onChanged] follows at once, before the next build: keep the
  /// page and the size in two fields, and load after both.
  final ValueChanged<int>? onPageSizeChanged;

  /// Null shows the list when there are more than 50 items.
  final bool? showSizeChanger;
  final List<int> pageSizeOptions;

  /// What stays after a new page size. The page never goes past the last one.
  final IPaginationKeep keepOnResize;

  /// The text before the pages, from the total and the first and last item number of the page.
  final String Function(int total, ({int first, int last}) range)? showTotal;

  /// One page less on each side of the current page, and jumps of three pages.
  final bool showLessItems;

  /// Previous, a page field and next, nothing else.
  final bool simple;

  /// `xs` and `sm` are drawn smaller; the target stays as large.
  final IspaSize size;
  final bool disabled;

  @override
  State<IPagination> createState() => _IPaginationState();
}

class _IPaginationState extends State<IPagination> {
  int _typed = 0;

  int get _pages => pageCount(widget.total, widget.pageSize);
  int get _page => widget.current.clamp(1, math.max<int>(1, _pages));
  bool get _off => widget.disabled || widget.onChanged == null;

  void _go(int to) {
    final next = to.clamp(1, math.max<int>(1, _pages));
    if (!_off && next != _page) widget.onChanged!(next);
  }

  Future<void> _chooseSize(String label) async {
    final texts = IspaTheme.textsOf(context);
    final perPage = texts('ispa.pagination.perPage', '/ page');
    final sizes = {...widget.pageSizeOptions, widget.pageSize}.toList()..sort();
    final chosen = await showIspaPanel<int>(
      context,
      label: label,
      builder: (context) {
        final theme = IspaTheme.of(context);
        return IspaSheet(
          title: label,
          child: Column(
            children: [
              for (final size in sizes)
                Semantics(
                  container: true,
                  button: true,
                  selected: size == widget.pageSize,
                  child: IspaPressable(
                    onPressed: () => Navigator.of(context).pop(size),
                    builder: (context, state) => ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 48, minWidth: double.infinity),
                      child: Row(
                        spacing: 8,
                        children: [
                          Expanded(child: Text('$size $perPage', style: theme.text(16))),
                          if (size == widget.pageSize) IIcon(IspaIcons.check, color: theme.colors.primaryInk),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
    if (!mounted || chosen == null || chosen == widget.pageSize) return;
    final kept = pageAfterResize(_page, widget.pageSize, chosen, widget.total, keepItem: widget.keepOnResize == IPaginationKeep.item);
    widget.onPageSizeChanged!(chosen);
    if (kept != _page) widget.onChanged?.call(kept);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final page = _page;
    final pages = _pages;
    final sizes = widget.onPageSizeChanged != null && (widget.showSizeChanger ?? widget.total > 50);
    final sizeText = '${widget.pageSize} ${texts('ispa.pagination.perPage', '/ page')}';
    final sizeLabel = texts('ispa.pagination.pageSize', 'Page size');
    final box = widget.size == IspaSize.xs || widget.size == IspaSize.sm ? 32.0 : 40.0;
    final fontSize = box < 40 ? 13.0 : 15.0;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: texts('ispa.pagination.label', 'Pagination'),
      child: Wrap(
        spacing: 8,
        runSpacing: 4,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          if (widget.showTotal case final showTotal?)
            Text(
              showTotal(widget.total, pageRange(page, widget.pageSize, widget.total)),
              style: theme.text(fontSize, color: theme.colors.inkMuted),
            ),
          LayoutBuilder(builder: (context, constraints) => _row(context, constraints.maxWidth, page, pages, box, fontSize)),
          if (sizes)
            IButton(
              size: widget.size,
              semanticLabel: '$sizeLabel, $sizeText',
              trailing: const IIcon(IspaIcons.chevronDown),
              onPressed: _off ? null : () => _chooseSize(sizeLabel),
              child: Text(sizeText),
            ),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, double width, int page, int pages, double box, double fontSize) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final digit = IspaTheme.textScalerOf(context).scale(fontSize) * 0.6;
    final itemWidth = math.max(theme.tapTarget, '$pages'.length * digit + 12);

    Widget button(String label, Widget child, VoidCallback? onPressed, {bool current = false}) => Semantics(
      container: true,
      button: true,
      enabled: onPressed != null && !_off,
      selected: current,
      label: label,
      child: IspaPressable(
        onPressed: onPressed,
        enabled: onPressed != null && !_off,
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: theme.radius,
          gap: 0,
          child: Container(
            constraints: BoxConstraints(minWidth: box, minHeight: box),
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: current ? theme.colors.surface : (state.active ? theme.colors.ink.withValues(alpha: 0.08) : null),
              borderRadius: BorderRadius.circular(theme.radius),
              border: current ? Border.all(color: theme.colors.primary) : null,
            ),
            child: ExcludeSemantics(child: child),
          ),
        ),
      ),
    );

    // The box hugs its text: alignment alone would take all the width that is offered.
    Widget text(String value, {bool current = false}) => Text(
      value,
      style: theme.text(
        fontSize,
        weight: current ? FontWeight.w600 : FontWeight.w400,
        color: _off ? theme.colors.inkFaint : (current ? theme.colors.primaryInk : theme.colors.ink),
        tabular: true,
      ),
    );

    Widget step(bool forward) {
      final enabled = forward ? page < pages : page > 1;
      return button(
        forward ? texts('ispa.pagination.next', 'Next Page') : texts('ispa.pagination.prev', 'Previous Page'),
        IIcon(
          forward != rtl ? IspaIcons.chevronRight : IspaIcons.chevronLeft,
          size: 18,
          color: _off || !enabled ? theme.colors.inkFaint : theme.colors.ink,
        ),
        enabled ? () => _go(page + (forward ? 1 : -1)) : null,
      );
    }

    var less = widget.showLessItems;
    var slots = pageWindow(page, pages, less);
    if ((slots.length + 2) * itemWidth > width && !less) {
      less = true;
      slots = pageWindow(page, pages, less);
    }
    final jump = less ? 3 : 5;
    final compact = (slots.length + 2) * itemWidth > width;

    final Widget middle;
    if (widget.simple) {
      middle = Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          SizedBox(
            width: math.max(64, itemWidth + 16),
            child: IInput(
              // A new key puts the page on screen back into the field, also after a number that does not exist.
              key: ValueKey((page, _typed)),
              initialValue: '$page',
              label: texts('ispa.pagination.label', 'Pagination'),
              size: widget.size,
              enabled: !_off,
              textAlign: TextAlign.center,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.go,
              onSubmitted: (value) {
                final typed = int.tryParse(value.trim());
                if (typed != null) _go(typed);
                setState(() => _typed++);
              },
            ),
          ),
          Text('/ $pages', style: theme.text(fontSize, tabular: true)),
        ],
      );
    } else if (compact) {
      middle = Flexible(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8),
          child: Text('$page / $pages', textAlign: TextAlign.center, style: theme.text(fontSize, tabular: true)),
        ),
      );
    } else {
      middle = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (pages == 0) button('1', Center(widthFactor: 1, heightFactor: 1, child: text('1')), null),
          for (final slot in slots)
            switch (slot) {
              PageNumber(page: final number) => button(
                '$number',
                Center(widthFactor: 1, heightFactor: 1, child: text('$number', current: number == page)),
                () => _go(number),
                current: number == page,
              ),
              PrevJump() => button(
                less ? texts('ispa.pagination.prev3', 'Previous 3 Pages') : texts('ispa.pagination.prev5', 'Previous 5 Pages'),
                Center(widthFactor: 1, heightFactor: 1, child: text('•••')),
                () => _go(page - jump),
              ),
              NextJump() => button(
                less ? texts('ispa.pagination.next3', 'Next 3 Pages') : texts('ispa.pagination.next5', 'Next 5 Pages'),
                Center(widthFactor: 1, heightFactor: 1, child: text('•••')),
                () => _go(page + jump),
              ),
            },
        ],
      );
    }
    return Row(mainAxisSize: MainAxisSize.min, children: [step(false), middle, step(true)]);
  }
}
