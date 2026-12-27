import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// The index that an arrow key, Home or End goes to in a row of choices, skipping the disabled ones and wrapping at the ends; null for
/// another key. The radio group, the segmented control and the tabs share it.
int? ispaRovingTarget(KeyEvent event, TextDirection direction, int index, List<bool> enabled) {
  if (event is KeyUpEvent) return null;
  final key = event.logicalKey;
  final rtl = direction == TextDirection.rtl;
  final count = enabled.length;
  var at = index;
  var step = 1;
  if (key == LogicalKeyboardKey.home) {
    at = -1;
  } else if (key == LogicalKeyboardKey.end) {
    (at, step) = (count, -1);
  } else if (key == LogicalKeyboardKey.arrowDown || key == (rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight)) {
    step = 1;
  } else if (key == LogicalKeyboardKey.arrowUp || key == (rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft)) {
    step = -1;
  } else {
    return null;
  }
  for (var tries = 0; tries < count; tries++) {
    at = (at + step) % count;
    if (enabled[at]) return at;
  }
  return null;
}

/// One choice of several, drawn as a dot with a text. It is chosen when [value] equals [groupValue].
///
/// Contract: packages/contracts/components/radio.md
class IRadio<T> extends StatelessWidget {
  const IRadio({super.key, required this.value, required this.groupValue, required this.onChanged, this.child, this.label, this.focusNode});

  final T value;
  final T? groupValue;

  /// Null disables it.
  final ValueChanged<T>? onChanged;
  final Widget? child;

  /// What a screen reader says, for a radio without a text.
  final String? label;
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final checked = value == groupValue;
    final enabled = onChanged != null;
    return Semantics(
      container: true,
      inMutuallyExclusiveGroup: true,
      checked: checked,
      selected: ispaChosen(checked),
      enabled: enabled,
      label: label,
      child: IspaPressable(
        onPressed: enabled ? () => onChanged!(value) : null,
        enabled: enabled,
        focusNode: focusNode,
        builder: (context, state) => Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 10,
          children: [
            _Dot(checked: checked, enabled: enabled, active: state.active, focused: state.focused),
            if (child != null)
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: DefaultTextStyle(
                    style: theme.text(16, color: enabled ? theme.colors.ink : theme.colors.inkFaint, height: 1.4),
                    child: child!,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Dot extends StatelessWidget {
  const _Dot({required this.checked, required this.enabled, this.active = false, this.focused = false});

  final bool checked;
  final bool enabled;
  final bool active;
  final bool focused;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    return IspaFocusRing(
      visible: focused,
      radius: 10,
      child: AnimatedContainer(
        duration: IspaTheme.durationOf(context, (m) => m.fast),
        curve: theme.motion.standardCurve,
        width: 20,
        height: 20,
        decoration: BoxDecoration(
          color: enabled ? colors.surface : colors.surfaceSunken,
          shape: BoxShape.circle,
          border: Border.all(
            color: !enabled ? colors.borderStrong : (checked || active ? colors.primary : colors.borderStrong),
            width: checked ? 6 : 1,
          ),
        ),
      ),
    );
  }
}

/// One choice of an [IRadioGroup]. [description] and [extra] are for cards.
@immutable
class IRadioOption<T> {
  const IRadioOption({required this.value, required this.label, this.disabled = false, this.description, this.extra});

  final T value;
  final String label;
  final bool disabled;

  /// A line under the label of a card.
  final String? description;

  /// A short text at the end of a card, such as a price.
  final String? extra;
}

/// Dots, joined button segments or cards.
enum IRadioOptionType { neutral, button, card }

/// How a chosen button segment looks: a coloured edge and text, or filled.
enum IRadioButtonStyle { outline, solid }

/// Radios, button segments or cards that hold the one chosen value. The group is one tab stop; arrow keys move the choice.
///
/// Contract: packages/contracts/components/radio-group.md
class IRadioGroup<T> extends StatefulWidget {
  const IRadioGroup({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.optionType = IRadioOptionType.neutral,
    this.buttonStyle = IRadioButtonStyle.outline,
    this.size = IspaSize.base,
    this.cols = 1,
    this.label,
    this.status,
  });

  final List<IRadioOption<T>> options;
  final T? value;

  /// Null disables every option.
  final ValueChanged<T>? onChanged;
  final IRadioOptionType optionType;
  final IRadioButtonStyle buttonStyle;

  /// The height of button segments.
  final IspaSize size;

  /// The number of card columns where the group is at least 640 wide.
  final int cols;
  final String? label;
  final IspaStatus? status;

  @override
  State<IRadioGroup<T>> createState() => _IRadioGroupState<T>();
}

class _IRadioGroupState<T> extends State<IRadioGroup<T>> {
  final _nodes = <FocusNode>[];

  @override
  void dispose() {
    for (final node in _nodes) {
      node.dispose();
    }
    super.dispose();
  }

  bool _enabled(int i) => widget.onChanged != null && !widget.options[i].disabled;

  @override
  Widget build(BuildContext context) {
    final field = IspaField.of(context, label: widget.label, status: widget.status);
    final options = widget.options;
    while (_nodes.length < options.length) {
      _nodes.add(FocusNode(debugLabel: 'IRadioGroup'));
    }
    final enabled = [for (var i = 0; i < options.length; i++) _enabled(i)];
    var stop = options.indexWhere((o) => o.value == widget.value);
    if (stop < 0 || !enabled[stop]) stop = enabled.indexOf(true);
    for (var i = 0; i < options.length; i++) {
      _nodes[i].skipTraversal = i != stop;
    }
    final direction = Directionality.of(context);

    Widget keys(int i, Widget child) => Focus(
      canRequestFocus: false,
      skipTraversal: true,
      includeSemantics: false,
      onKeyEvent: (_, event) {
        final to = ispaRovingTarget(event, direction, i, enabled);
        if (to == null) return KeyEventResult.ignored;
        _nodes[to].requestFocus();
        widget.onChanged?.call(options[to].value);
        return KeyEventResult.handled;
      },
      child: child,
    );
    void choose(int i) => widget.onChanged!(options[i].value);

    final Widget body = switch (widget.optionType) {
      IRadioOptionType.neutral => Wrap(
        spacing: 20,
        children: [
          for (var i = 0; i < options.length; i++)
            keys(
              i,
              IRadio<T>(
                value: options[i].value,
                groupValue: widget.value,
                onChanged: enabled[i] ? widget.onChanged : null,
                focusNode: _nodes[i],
                child: Text(options[i].label),
              ),
            ),
        ],
      ),
      IRadioOptionType.button => _segments(context, enabled, keys, choose, field.status),
      IRadioOptionType.card => LayoutBuilder(
        builder: (context, constraints) {
          final cols = constraints.maxWidth >= 640 ? widget.cols.clamp(1, 12) : 1;
          final width = (constraints.maxWidth - 12 * (cols - 1)) / cols;
          return Wrap(
            spacing: 12,
            runSpacing: 12,
            children: [
              for (var i = 0; i < options.length; i++)
                SizedBox(width: width, child: keys(i, _card(context, i, enabled[i], () => choose(i)))),
            ],
          );
        },
      ),
    };
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: field.label,
      hint: field.message,
      child: IspaFieldScope.none(child: body),
    );
  }

  Widget _segments(
    BuildContext context,
    List<bool> enabled,
    Widget Function(int, Widget) keys,
    void Function(int) choose,
    IspaStatus? status,
  ) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final size = widget.size;
    final solid = widget.buttonStyle == IRadioButtonStyle.solid;
    final last = widget.options.length - 1;
    Widget segment(int i) {
      final option = widget.options[i];
      final checked = option.value == widget.value;
      final radius = BorderRadiusDirectional.horizontal(
        start: Radius.circular(i == 0 ? theme.radius : 0),
        end: Radius.circular(i == last ? theme.radius : 0),
      );
      final fill = checked && solid
          ? (enabled[i] ? colors.primary : colors.borderStrong)
          : (enabled[i] ? colors.surface : colors.surfaceSunken);
      final ink = !enabled[i]
          ? (checked && solid ? colors.ink : colors.inkFaint)
          : (checked ? (solid ? colors.onPrimary : colors.primaryInk) : colors.ink);
      return keys(
        i,
        Semantics(
          container: true,
          inMutuallyExclusiveGroup: true,
          checked: checked,
          selected: ispaChosen(checked),
          enabled: enabled[i],
          child: IspaPressable(
            onPressed: enabled[i] ? () => choose(i) : null,
            enabled: enabled[i],
            focusNode: _nodes[i],
            builder: (context, state) => IspaFocusRing(
              visible: state.focused,
              radius: theme.radius,
              gap: 0,
              child: Container(
                constraints: BoxConstraints(minHeight: size.height, minWidth: theme.tapTarget),
                padding: EdgeInsets.symmetric(horizontal: size.padding, vertical: 4),
                decoration: BoxDecoration(color: state.active && !checked ? colors.surfaceHover : fill, borderRadius: radius),
                foregroundDecoration: BoxDecoration(
                  borderRadius: radius,
                  border: Border.all(
                    color: checked && enabled[i] ? colors.primary : (status == IspaStatus.error ? colors.danger : colors.borderStrong),
                    width: checked ? 1.5 : 0.5,
                  ),
                ),
                child: Center(
                  widthFactor: 1,
                  child: Text(
                    option.label,
                    style: theme.text(size.fontSize, weight: FontWeight.w500, color: ink, height: 1.25),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    // One row that scrolls sideways when it does not fit.
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: IntrinsicHeight(
        child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (var i = 0; i <= last; i++) segment(i)]),
      ),
    );
  }

  Widget _card(BuildContext context, int i, bool enabled, VoidCallback onPressed) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final option = widget.options[i];
    final checked = option.value == widget.value;
    final ink = enabled ? colors.ink : colors.inkFaint;
    return Semantics(
      container: true,
      inMutuallyExclusiveGroup: true,
      checked: checked,
      selected: ispaChosen(checked),
      enabled: enabled,
      child: IspaPressable(
        onPressed: enabled ? onPressed : null,
        enabled: enabled,
        focusNode: _nodes[i],
        builder: (context, state) => IspaFocusRing(
          visible: state.focused,
          radius: theme.cardRadius,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: enabled ? colors.surface : colors.surfaceSunken,
              borderRadius: BorderRadius.circular(theme.cardRadius),
            ),
            foregroundDecoration: BoxDecoration(
              borderRadius: BorderRadius.circular(theme.cardRadius),
              border: Border.all(
                color: enabled && (checked || state.active) ? colors.primary : colors.borderStrong,
                width: checked ? 2 : 1,
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                Padding(
                  padding: const EdgeInsets.only(top: 1),
                  child: _Dot(checked: checked, enabled: enabled),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 4,
                    children: [
                      Text(
                        option.label,
                        style: theme.text(16, weight: FontWeight.w600, color: ink, height: 1.4),
                      ),
                      if (option.description case final description?)
                        Text(description, style: theme.text(14, color: enabled ? colors.inkMuted : colors.inkFaint, height: 1.4)),
                    ],
                  ),
                ),
                if (option.extra case final extra?)
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 96),
                    child: Text(
                      extra,
                      textAlign: TextAlign.end,
                      style: theme.text(15, weight: FontWeight.w600, color: ink),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
