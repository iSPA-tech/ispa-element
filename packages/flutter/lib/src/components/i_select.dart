import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/text.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';
import 'i_input.dart';

/// A line of the list of an [ISelect]: an [ISelectOption] or an [ISelectGroup].
@immutable
sealed class ISelectEntry<T> {
  const ISelectEntry(this.label);

  final String label;
}

/// One choice. The values of a list are unique.
class ISelectOption<T> extends ISelectEntry<T> {
  const ISelectOption(this.value, String label, {this.disabled = false, this.icon, this.description}) : super(label);

  final T value;
  final bool disabled;
  final Widget? icon;

  /// A second line under the label.
  final String? description;
}

/// Options under a heading.
class ISelectGroup<T> extends ISelectEntry<T> {
  const ISelectGroup(super.label, this.options);

  final List<ISelectOption<T>> options;
}

/// Draws the content of a row of the list instead of the icon, the label and the description.
typedef ISelectOptionBuilder<T> = Widget Function(BuildContext context, ISelectOption<T> option, bool selected);

/// Field that opens a list of options in a sheet: one value, or several with [ISelect.multiple], with search, option groups and long lists.
///
/// Contract: packages/contracts/components/select.md
class ISelect<T> extends StatefulWidget {
  /// One value. A tap on an option chooses it and closes the list.
  const ISelect({
    super.key,
    required this.value,
    required this.onChanged,
    required this.options,
    this.placeholder,
    this.label,
    this.size = IspaSize.base,
    this.status,
    this.allowClear = false,
    this.showSearch = false,
    this.filterOption = true,
    this.onSearch,
    this.loading = false,
    this.notFoundContent,
    this.optionBuilder,
    this.onDropdownVisibleChange,
    this.focusNode,
  }) : multiple = false,
       values = const [],
       onValuesChanged = null,
       maxTagCount = null;

  /// Several values, shown as tags. The list stays open until "Done".
  const ISelect.multiple({
    super.key,
    required this.values,
    required ValueChanged<List<T>>? onChanged,
    required this.options,
    this.placeholder,
    this.label,
    this.size = IspaSize.base,
    this.status,
    this.allowClear = false,
    this.showSearch = false,
    this.filterOption = true,
    this.onSearch,
    this.loading = false,
    this.notFoundContent,
    this.maxTagCount,
    this.optionBuilder,
    this.onDropdownVisibleChange,
    this.focusNode,
  }) : multiple = true,
       value = null,
       onChanged = null,
       onValuesChanged = onChanged;

  final bool multiple;

  /// The chosen value of a single select; null is nothing.
  final T? value;

  /// The chosen values of [ISelect.multiple].
  final List<T> values;

  /// Of a single select; null disables it.
  final ValueChanged<T?>? onChanged;

  /// Of [ISelect.multiple], where it is the `onChanged` argument.
  final ValueChanged<List<T>>? onValuesChanged;
  final List<ISelectEntry<T>> options;
  final String? placeholder;

  /// What a screen reader says, and the title of the list, for a field without a form item around it.
  final String? label;
  final IspaSize size;
  final IspaStatus? status;
  final bool allowClear;

  /// A search field above the list.
  final bool showSearch;

  /// False leaves the filtering to the app, which answers [onSearch] with new [options].
  final bool filterOption;
  final ValueChanged<String>? onSearch;
  final bool loading;

  /// Shown when there is no option, instead of "No data".
  final String? notFoundContent;

  /// Shows that many tags and counts the rest.
  final int? maxTagCount;
  final ISelectOptionBuilder<T>? optionBuilder;
  final ValueChanged<bool>? onDropdownVisibleChange;
  final FocusNode? focusNode;

  @override
  State<ISelect<T>> createState() => _ISelectState<T>();
}

class _ISelectState<T> extends State<ISelect<T>> {
  /// Tells the open sheet, which is on another route, that the widget has changed.
  final _changes = ValueNotifier(0);

  /// Every option there has been, so that a chosen one keeps its label when a search brings other options.
  final _seen = <T, ISelectOption<T>>{};
  bool _open = false;

  bool get _enabled => widget.multiple ? widget.onValuesChanged != null : widget.onChanged != null;
  List<T> get _chosen => widget.multiple ? widget.values : [?widget.value];

  Iterable<ISelectOption<T>> get _all sync* {
    for (final entry in widget.options) {
      switch (entry) {
        case ISelectOption<T>():
          yield entry;
        case ISelectGroup<T>(:final options):
          yield* options;
      }
    }
  }

  void _remember() {
    for (final option in _all) {
      _seen[option.value] = option;
    }
  }

  String _labelOf(T value) => _seen[value]?.label ?? '$value';

  @override
  void initState() {
    super.initState();
    _remember();
  }

  @override
  void didUpdateWidget(ISelect<T> old) {
    super.didUpdateWidget(old);
    _remember();
    if (_open) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _changes.value++;
      });
    }
  }

  @override
  void dispose() {
    // An open sheet closes itself when it hears that its field is gone.
    final changes = _changes;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      changes.value++;
      changes.dispose();
    });
    super.dispose();
  }

  void _toggle(T value) {
    final values = widget.values;
    widget.onValuesChanged?.call(values.contains(value) ? [...values.where((v) => v != value)] : [...values, value]);
  }

  Future<void> _show(String? title) async {
    if (_open || !_enabled) return;
    setState(() => _open = true);
    widget.onDropdownVisibleChange?.call(true);
    await showIspaPanel<void>(context, label: title, builder: (_) => _SelectSheet<T>(this, title));
    if (!mounted) return;
    setState(() => _open = false);
    widget.onDropdownVisibleChange?.call(false);
  }

  Widget _tag(IspaThemeData theme, String text) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
    decoration: BoxDecoration(
      color: theme.colors.surfaceSunken,
      borderRadius: BorderRadius.circular(4),
      border: Border.all(color: theme.colors.border),
    ),
    child: Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: theme.text(13, height: 1.4, color: _enabled ? theme.colors.ink : theme.colors.inkFaint),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final field = IspaField.of(context, label: widget.label, status: widget.status);
    final chosen = _chosen;
    final shown = math.min(widget.maxTagCount ?? chosen.length, chosen.length);
    final Widget content;
    if (chosen.isEmpty) {
      content = Text(widget.placeholder ?? '', style: TextStyle(color: theme.colors.inkFaint));
    } else if (!widget.multiple) {
      content = Text(_labelOf(chosen.first));
    } else {
      content = Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Wrap(
          spacing: 4,
          runSpacing: 4,
          children: [
            for (final value in chosen.take(shown)) _tag(theme, _labelOf(value)),
            if (chosen.length > shown) _tag(theme, '+${chosen.length - shown}'),
          ],
        ),
      );
    }
    final arrow = widget.loading
        ? IspaRing(size: widget.size.icon)
        : AnimatedRotation(
            turns: _open ? 0.5 : 0,
            duration: IspaTheme.durationOf(context, (m) => m.fast),
            child: const IIcon(IspaIcons.chevronDown),
          );
    return IspaPickerField(
      onPressed: () => _show(field.label ?? widget.placeholder),
      value: chosen.isEmpty ? widget.placeholder ?? '' : chosen.map(_labelOf).join(', '),
      label: widget.label,
      status: widget.status,
      size: widget.size,
      enabled: _enabled,
      expanded: _open,
      focusNode: widget.focusNode,
      suffix: arrow,
      clearLabel: texts('ispa.select.clear', 'Clear'),
      onClear: widget.allowClear && chosen.isNotEmpty
          ? () => widget.multiple ? widget.onValuesChanged?.call(<T>[]) : widget.onChanged?.call(null)
          : null,
      child: content,
    );
  }
}

/// A heading or an option of the list in the sheet.
typedef _Row<T> = ({String? heading, ISelectOption<T>? option, bool grouped});

class _SelectSheet<T> extends StatefulWidget {
  const _SelectSheet(this.select, this.title);

  final _ISelectState<T> select;
  final String? title;

  @override
  State<_SelectSheet<T>> createState() => _SelectSheetState<T>();
}

class _SelectSheetState<T> extends State<_SelectSheet<T>> {
  final _query = TextEditingController();
  final _chosenKey = GlobalKey();
  ScrollController? _scroll;
  bool _closing = false;

  _ISelectState<T> get _select => widget.select;

  List<_Row<T>> _rows() {
    final select = _select.widget;
    final query = select.showSearch && select.filterOption ? foldText(_query.text) : '';
    bool matches(ISelectOption<T> option) => query.isEmpty || foldText('${option.label} ${option.description ?? ''}').contains(query);
    final rows = <_Row<T>>[];
    for (final entry in select.options) {
      switch (entry) {
        case ISelectOption<T>():
          if (matches(entry)) rows.add((heading: null, option: entry, grouped: false));
        case ISelectGroup<T>(:final label, :final options):
          final found = options.where(matches).toList();
          if (found.isEmpty) continue;
          rows.add((heading: label, option: null, grouped: false));
          rows.addAll([for (final option in found) (heading: null, option: option, grouped: true)]);
      }
    }
    return rows;
  }

  // Opens the list at the chosen option: first near it by an estimate of the row heights, then exactly.
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_scroll != null) return;
    final chosen = _select._chosen;
    final rows = _rows();
    final index = rows.indexWhere((row) => row.option != null && chosen.contains(row.option!.value));
    final scaler = MediaQuery.textScalerOf(context);
    var offset = 0.0;
    for (var i = 0; i < index; i++) {
      final option = rows[i].option;
      final lines = option == null
          ? scaler.scale(13) * 1.4 + 16
          : scaler.scale(16) * 1.4 + (option.description == null ? 0 : scaler.scale(13) * 1.4) + 16;
      offset += option == null ? lines : math.max(48.0, lines);
    }
    _scroll = ScrollController(initialScrollOffset: math.max(0, offset - 96));
    if (index < 0) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final row = _chosenKey.currentContext;
      if (row != null) Scrollable.ensureVisible(row, alignment: 0.5);
    });
  }

  @override
  void dispose() {
    _query.dispose();
    _scroll?.dispose();
    super.dispose();
  }

  void _close() {
    if (_closing) return;
    _closing = true;
    final route = ModalRoute.of(context)!;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (route.isActive) route.navigator?.removeRoute(route);
    });
  }

  void _pick(ISelectOption<T> option) {
    final select = _select.widget;
    if (select.multiple) {
      _select._toggle(option.value);
      return;
    }
    if (select.value != option.value) select.onChanged?.call(option.value);
    Navigator.of(context).pop();
  }

  Widget _option(ISelectOption<T> option, bool grouped, Key? key) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final select = _select.widget;
    final selected = _select._chosen.contains(option.value);
    final ink = option.disabled ? colors.inkFaint : colors.ink;
    return Semantics(
      key: key,
      container: true,
      button: true,
      enabled: !option.disabled,
      selected: select.multiple ? null : selected,
      checked: select.multiple ? selected : null,
      inMutuallyExclusiveGroup: !select.multiple,
      label: option.description == null ? option.label : '${option.label}, ${option.description}',
      child: IspaPressable(
        enabled: !option.disabled,
        onPressed: () => _pick(option),
        builder: (context, state) => ExcludeSemantics(
          child: Container(
            constraints: const BoxConstraints(minHeight: 48),
            padding: EdgeInsetsDirectional.only(start: grouped ? 24 : 12, end: 12, top: 8, bottom: 8),
            decoration: BoxDecoration(
              color: selected ? colors.primarySoft : (state.active || state.focused ? colors.surfaceSunken : null),
              borderRadius: BorderRadius.circular(theme.radius),
            ),
            child: Row(
              children: [
                Expanded(
                  child: DefaultTextStyle(
                    style: theme.text(16, color: ink, height: 1.4, weight: selected ? FontWeight.w600 : FontWeight.w400),
                    child: IconTheme(
                      data: IconThemeData(size: 20, color: ink),
                      child:
                          select.optionBuilder?.call(context, option, selected) ??
                          Row(
                            children: [
                              if (option.icon case final icon?) Padding(padding: const EdgeInsetsDirectional.only(end: 10), child: icon),
                              Expanded(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(option.label),
                                    if (option.description case final description?)
                                      Text(
                                        description,
                                        style: theme.text(13, height: 1.4, color: option.disabled ? colors.inkFaint : colors.inkMuted),
                                      ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                SizedBox(width: 18, child: selected ? IIcon(IspaIcons.check, size: 18, color: colors.primaryInk) : null),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: Listenable.merge([_select._changes, _query]),
    builder: (context, _) {
      if (!_select.mounted || !_select._enabled) {
        _close();
        return const SizedBox.shrink();
      }
      final theme = IspaTheme.of(context);
      final texts = IspaTheme.textsOf(context);
      final select = _select.widget;
      final rows = _rows();
      final chosen = _select._chosen;
      final first = rows.indexWhere((row) => row.option != null && chosen.contains(row.option!.value));
      final Widget body;
      if (rows.isEmpty) {
        body = Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: select.loading
              ? Center(
                  heightFactor: 1,
                  child: Semantics(liveRegion: true, label: texts('ispa.spin.loading', 'Loading'), child: const IspaRing()),
                )
              : Semantics(
                  liveRegion: true,
                  child: Text(
                    select.notFoundContent ?? texts('ispa.select.empty', 'No data'),
                    textAlign: TextAlign.center,
                    style: theme.text(15, color: theme.colors.inkMuted),
                  ),
                ),
        );
      } else {
        body = ListView.builder(
          controller: _scroll,
          shrinkWrap: true,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          itemCount: rows.length,
          itemBuilder: (context, index) {
            final row = rows[index];
            if (row.option case final option?) return _option(option, row.grouped, index == first ? _chosenKey : null);
            return Semantics(
              header: true,
              child: Padding(
                padding: const EdgeInsetsDirectional.only(start: 12, end: 12, top: 12, bottom: 4),
                child: Text(
                  row.heading!,
                  style: theme.text(13, height: 1.4, weight: FontWeight.w500, color: theme.colors.inkMuted),
                ),
              ),
            );
          },
        );
      }
      return IspaSheet(
        scrolls: false,
        padding: EdgeInsets.zero,
        title: widget.title,
        showClose: true,
        header: select.showSearch
            ? IspaFieldScope.none(
                child: IInput(
                  controller: _query,
                  label: texts('ispa.input.search', 'Search'),
                  placeholder: texts('ispa.input.search', 'Search'),
                  prefix: const IIcon(IspaIcons.search),
                  allowClear: true,
                  textInputAction: TextInputAction.search,
                  autocorrect: false,
                  onChanged: select.onSearch,
                ),
              )
            : null,
        footer: select.multiple
            ? IButton(
                block: true,
                variant: IButtonVariant.primary,
                onPressed: () => Navigator.of(context).pop(),
                child: Text(texts('ispa.native.done', 'Done')),
              )
            : null,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (select.loading && rows.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Center(
                  child: Semantics(liveRegion: true, label: texts('ispa.spin.loading', 'Loading'), child: const IspaRing(size: 20)),
                ),
              ),
            Flexible(child: body),
          ],
        ),
      );
    },
  );
}
