import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import 'icon.dart';
import 'pressable.dart';
import 'size.dart';

/// What a form item tells the control inside it: its label, its message and its state.
class IspaFieldScope extends InheritedWidget {
  const IspaFieldScope({
    super.key,
    this.label,
    this.message,
    this.status,
    this.required = false,
    this.claim,
    this.changed,
    required super.child,
  });

  final String? label;

  /// The error, or the help when there is no error.
  final String? message;
  final IspaStatus? status;
  final bool required;

  /// A control calls it to say that it reads the label itself, so that a screen reader does not say it twice.
  final VoidCallback? claim;

  /// A text field calls it when its text changed: a page that holds the text in a controller does not build the item again for it.
  final VoidCallback? changed;

  /// Shields what is inside a component (the search field of a list) from the item around it.
  static Widget none({required Widget child}) => IspaFieldScope(child: child);

  @override
  bool updateShouldNotify(IspaFieldScope old) =>
      old.label != label || old.message != message || old.status != status || old.required != required;
}

/// The state and the semantics of a field: its own values first, then those of the form item around it.
@immutable
class IspaField {
  const IspaField._({this.label, this.message, this.status, this.required = false, this.changed});

  /// Call it in `build`.
  factory IspaField.of(BuildContext context, {String? label, IspaStatus? status, bool? required}) {
    final item = context.dependOnInheritedWidgetOfExactType<IspaFieldScope>();
    if (item?.label != null) item?.claim?.call();
    return IspaField._(
      label: label ?? item?.label,
      message: item?.message,
      status: status ?? item?.status,
      required: required ?? item?.required ?? false,
      changed: item?.changed,
    );
  }

  final String? label;
  final String? message;
  final IspaStatus? status;
  final bool required;
  final VoidCallback? changed;

  bool get invalid => status == IspaStatus.error;
  SemanticsValidationResult get validation => invalid ? SemanticsValidationResult.invalid : SemanticsValidationResult.none;
}

/// The box of a field: fill, edge and corners. The edge says focus, error and warning. It is drawn inside, so it moves nothing.
class IspaFieldBox extends StatelessWidget {
  const IspaFieldBox({
    super.key,
    this.size = IspaSize.base,
    this.status,
    this.focused = false,
    this.hovered = false,
    this.enabled = true,
    this.padding,
    this.borderRadius,
    this.crossAxisAlignment = CrossAxisAlignment.center,
    required this.children,
  });

  final IspaSize size;
  final IspaStatus? status;
  final bool focused;
  final bool hovered;
  final bool enabled;

  /// Null takes the one of the size at the start and the end.
  final EdgeInsetsGeometry? padding;

  /// For a field with something attached to it: that side is square.
  final BorderRadius? borderRadius;
  final CrossAxisAlignment crossAxisAlignment;

  /// In a row. The text is the caller's [Expanded].
  final List<Widget> children;

  static Color edgeOf(IspaColors colors, {IspaStatus? status, bool focused = false, bool hovered = false, bool enabled = true}) => !enabled
      ? colors.borderStrong
      : switch (status) {
          IspaStatus.error => colors.danger,
          IspaStatus.warning => colors.warning,
          _ => focused ? colors.focus : (hovered ? colors.primary : colors.borderStrong),
        };

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    return AnimatedContainer(
      duration: IspaTheme.durationOf(context, (m) => m.fast),
      curve: theme.motion.standardCurve,
      constraints: BoxConstraints(minHeight: size.height),
      decoration: BoxDecoration(
        color: enabled ? colors.surface : colors.surfaceSunken,
        borderRadius: borderRadius ?? BorderRadius.circular(theme.radius),
      ),
      // Over the content, so that a filled addon or a scrolled text never covers it.
      foregroundDecoration: BoxDecoration(
        borderRadius: borderRadius ?? BorderRadius.circular(theme.radius),
        border: Border.all(
          color: edgeOf(colors, status: status, focused: focused, hovered: hovered, enabled: enabled),
          width: focused && enabled ? 2 : 1,
        ),
      ),
      child: Padding(
        padding: padding ?? EdgeInsetsDirectional.symmetric(horizontal: size.padding),
        child: Row(crossAxisAlignment: crossAxisAlignment, children: children),
      ),
    );
  }
}

/// A field that opens something (a list, a calendar): it looks like a text field and is pressed like a button.
///
/// [value] is what a screen reader says after the label. [suffix] is the icon at the end; with [onClear] a clear button stands before it.
class IspaPickerField extends StatelessWidget {
  const IspaPickerField({
    super.key,
    required this.onPressed,
    required this.child,
    required this.value,
    this.label,
    this.expanded = false,
    this.size = IspaSize.base,
    this.status,
    this.enabled = true,
    this.focusNode,
    this.suffix,
    this.onClear,
    this.clearLabel = 'Clear',
  });

  final VoidCallback onPressed;

  /// The chosen value or the placeholder.
  final Widget child;
  final String value;
  final String? label;

  /// What it opens is open.
  final bool expanded;
  final IspaSize size;
  final IspaStatus? status;
  final bool enabled;
  final FocusNode? focusNode;
  final Widget? suffix;
  final VoidCallback? onClear;
  final String clearLabel;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final field = IspaField.of(context, label: label, status: status);
    final clears = onClear != null && enabled;
    final opener = Semantics(
      container: true,
      button: true,
      enabled: enabled,
      label: field.label,
      value: value,
      hint: field.message,
      expanded: expanded,
      isRequired: field.required ? true : null,
      validationResult: field.validation,
      child: IspaPressable(
        onPressed: onPressed,
        enabled: enabled,
        focusNode: focusNode,
        focusOnTap: true,
        builder: (context, state) => ExcludeSemantics(
          child: IspaFieldBox(
            size: size,
            status: field.status,
            enabled: enabled,
            hovered: state.hovered,
            focused: expanded || state.focused,
            children: [
              Expanded(
                child: DefaultTextStyle(
                  style: theme.text(size.fontSize, color: enabled ? theme.colors.ink : theme.colors.inkFaint),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  child: child,
                ),
              ),
              // The place of the clear button, which lies over the field: a button in a button has no semantics of its own.
              if (clears) SizedBox(width: theme.tapTarget - size.gap),
              if (suffix case final suffix?)
                Padding(
                  padding: EdgeInsetsDirectional.only(start: size.gap),
                  child: IconTheme(
                    data: IconThemeData(size: size.icon, color: theme.colors.inkFaint),
                    child: suffix,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
    if (!clears) return opener;
    return Stack(
      alignment: AlignmentDirectional.centerEnd,
      children: [
        opener,
        Padding(
          padding: EdgeInsetsDirectional.only(end: suffix == null ? 0 : size.padding + size.icon),
          child: IspaIconButton(
            icon: const IIcon(IspaIcons.close),
            label: clearLabel,
            iconSize: size.icon - 2,
            size: size.icon + 10,
            color: theme.colors.inkFaint,
            tapTarget: Size.square(theme.tapTarget),
            onPressed: onClear,
          ),
        ),
      ],
    );
  }
}
