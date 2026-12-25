import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/text.dart';
import '../foundation/editable.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// Single-line text field with an optional clear button, character count, password toggle, search button, and something attached before or
/// after it.
///
/// Contract: packages/contracts/components/input.md
class IInput extends StatefulWidget {
  const IInput({
    super.key,
    this.controller,
    this.initialValue,
    this.focusNode,
    this.label,
    this.placeholder,
    this.size = IspaSize.base,
    this.status,
    this.enabled = true,
    this.readOnly = false,
    this.required,
    this.autofocus = false,
    this.password = false,
    this.visibilityToggle = true,
    this.search = false,
    this.allowClear = false,
    this.showCount = false,
    this.maxLength,
    this.prefix,
    this.suffix,
    this.addonBefore,
    this.addonAfter,
    this.keyboardType,
    this.textInputAction,
    this.textCapitalization = TextCapitalization.none,
    this.textAlign = TextAlign.start,
    this.autocorrect = true,
    this.enableSuggestions = true,
    this.autofillHints,
    this.inputFormatters,
    this.onChanged,
    this.onSubmitted,
    this.onSearch,
    this.onTapOutside,
  }) : assert(controller == null || initialValue == null, 'Give the text to the controller.');

  /// Null keeps the text in the field, starting with [initialValue].
  final TextEditingController? controller;
  final String? initialValue;
  final FocusNode? focusNode;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final String? placeholder;
  final IspaSize size;
  final IspaStatus? status;
  final bool enabled;
  final bool readOnly;
  final bool? required;
  final bool autofocus;

  /// Hides the text, with a button that shows it unless [visibilityToggle] is false.
  final bool password;
  final bool visibilityToggle;

  /// A search button at the end, and the search key on the keyboard. Both call [onSearch].
  final bool search;
  final bool allowClear;
  final bool showCount;

  /// The most characters, as a person counts them. More cannot be typed.
  final int? maxLength;

  /// Inside the field, before and after the text.
  final Widget? prefix;
  final Widget? suffix;

  /// Attached outside the field.
  final Widget? addonBefore;
  final Widget? addonAfter;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final TextCapitalization textCapitalization;
  final TextAlign textAlign;
  final bool autocorrect;
  final bool enableSuggestions;
  final Iterable<String>? autofillHints;
  final List<TextInputFormatter>? inputFormatters;

  /// Also after the clear button.
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final ValueChanged<String>? onSearch;
  final TapRegionCallback? onTapOutside;

  @override
  State<IInput> createState() => _IInputState();
}

class _IInputState extends State<IInput> {
  TextEditingController? _ownText;
  FocusNode? _ownFocus;
  TextEditingController get _text => widget.controller ?? (_ownText ??= TextEditingController(text: widget.initialValue));
  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'IInput'));
  bool _visible = false;
  bool _hovered = false;
  VoidCallback? _itemChanged;

  @override
  void dispose() {
    _ownText?.dispose();
    _ownFocus?.dispose();
    super.dispose();
  }

  void _changed(String text) {
    widget.onChanged?.call(text);
    _itemChanged?.call();
  }

  void _clear() {
    _text.clear();
    _changed('');
    if (widget.search) widget.onSearch?.call('');
    _focus.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final field = IspaField.of(context, label: widget.label, status: widget.status, required: widget.required);
    _itemChanged = field.changed;
    final size = widget.size;
    final radius = Radius.circular(theme.radius);
    final before = widget.addonBefore != null;
    final after = widget.addonAfter != null || widget.search;
    final ink = widget.enabled ? colors.ink : colors.inkFaint;
    Widget side(Widget child, {bool start = false}) => Padding(
      padding: EdgeInsetsDirectional.only(start: start ? 0 : size.gap, end: start ? size.gap : 0),
      child: IconTheme(
        data: IconThemeData(size: size.icon, color: colors.inkMuted),
        child: DefaultTextStyle(
          style: theme.text(size.fontSize, color: colors.inkMuted),
          child: child,
        ),
      ),
    );

    final box = IspaEditableArea(
      focusNode: _focus,
      enabled: widget.enabled,
      child: MouseRegion(
        onEnter: (_) => setState(() => _hovered = true),
        onExit: (_) => setState(() => _hovered = false),
        child: ListenableBuilder(
          listenable: Listenable.merge([_text, _focus]),
          builder: (context, input) {
            final clears = widget.allowClear && widget.enabled && !widget.readOnly && _text.text.isNotEmpty;
            final toggles = widget.password && widget.visibilityToggle;
            final buttonLast = toggles || (clears && !widget.showCount && widget.suffix == null);
            return IspaFieldBox(
              size: size,
              status: field.status,
              enabled: widget.enabled,
              focused: _focus.hasFocus,
              hovered: _hovered,
              borderRadius: BorderRadiusDirectional.horizontal(
                start: before ? Radius.zero : radius,
                end: after ? Radius.zero : radius,
              ).resolve(Directionality.of(context)),
              padding: EdgeInsetsDirectional.only(start: size.padding, end: buttonLast ? 0 : size.padding),
              children: [
                if (widget.prefix case final prefix?) side(prefix, start: true),
                Expanded(child: input!),
                if (clears)
                  IspaIconButton(
                    icon: const IIcon(IspaIcons.close),
                    label: texts('ispa.input.clear', 'Clear'),
                    iconSize: size.icon - 2,
                    color: colors.inkFaint,
                    size: 28,
                    tapTarget: Size(size.height.clamp(40, 48), size.height),
                    canRequestFocus: false,
                    onPressed: _clear,
                  ),
                if (widget.showCount)
                  side(
                    Text(
                      widget.maxLength == null ? '${countText(_text.text)}' : '${countText(_text.text)} / ${widget.maxLength}',
                      style: theme.text(12, color: colors.inkFaint, tabular: true),
                    ),
                  ),
                if (widget.suffix case final suffix?) side(suffix),
                if (toggles)
                  Semantics(
                    toggled: _visible,
                    child: IspaIconButton(
                      icon: IIcon(_visible ? IspaIcons.eye : IspaIcons.eyeOff),
                      label: texts('ispa.input.show_password', 'Show password'),
                      iconSize: size.icon,
                      size: 32,
                      tapTarget: Size(size.height.clamp(40, 48), size.height),
                      canRequestFocus: false,
                      onPressed: widget.enabled ? () => setState(() => _visible = !_visible) : null,
                    ),
                  ),
              ],
            );
          },
          child: Semantics(
            label: field.label,
            hint: field.message ?? widget.placeholder,
            isRequired: field.required ? true : null,
            validationResult: field.validation,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: IspaEditable(
                controller: _text,
                focusNode: _focus,
                style: theme.text(size.fontSize, color: ink, height: 1.4),
                placeholder: widget.placeholder,
                enabled: widget.enabled,
                readOnly: widget.readOnly,
                autofocus: widget.autofocus,
                obscureText: widget.password && !_visible,
                autocorrect: widget.autocorrect && !widget.password,
                enableSuggestions: widget.enableSuggestions && !widget.password,
                keyboardType: widget.keyboardType ?? (widget.password && _visible ? TextInputType.visiblePassword : null),
                textInputAction: widget.textInputAction ?? (widget.search ? TextInputAction.search : null),
                textCapitalization: widget.textCapitalization,
                textAlign: widget.textAlign,
                autofillHints: widget.autofillHints,
                inputFormatters: [...?widget.inputFormatters, if (widget.maxLength case final max?) LengthLimitingTextInputFormatter(max)],
                onChanged: _changed,
                onSubmitted: (text) {
                  widget.onSubmitted?.call(text);
                  if (widget.search) widget.onSearch?.call(text);
                },
                onTapOutside: widget.onTapOutside,
              ),
            ),
          ),
        ),
      ),
    );
    // The field is as tall as a finger needs, also in the small sizes.
    final target = IspaTapTarget(minSize: Size(0, theme.tapTarget), child: box);
    if (!before && !after) return target;

    // Open at the side of the field, which has an edge of its own.
    final edge = BorderSide(color: colors.borderStrong);
    Widget addon(Widget child, {required bool start}) => Container(
      constraints: BoxConstraints(minHeight: size.height),
      alignment: Alignment.center,
      padding: EdgeInsets.symmetric(horizontal: size.padding),
      decoration: BoxDecoration(
        color: colors.surfaceSunken,
        borderRadius: BorderRadiusDirectional.horizontal(start: start ? radius : Radius.zero, end: start ? Radius.zero : radius),
        border: BorderDirectional(top: edge, bottom: edge, start: start ? edge : BorderSide.none, end: start ? BorderSide.none : edge),
      ),
      child: IconTheme(
        data: IconThemeData(size: size.icon, color: colors.inkMuted),
        child: DefaultTextStyle(
          style: theme.text(size.fontSize, color: colors.inkMuted),
          child: child,
        ),
      ),
    );
    return IspaTapTarget(
      minSize: Size(0, theme.tapTarget),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.addonBefore case final child?) IntrinsicWidth(child: addon(child, start: true)),
            Expanded(child: box),
            if (widget.addonAfter case final child?)
              IntrinsicWidth(child: addon(child, start: false))
            else if (widget.search)
              Semantics(
                container: true,
                button: true,
                enabled: widget.enabled,
                label: texts('ispa.input.search', 'Search'),
                child: IspaPressable(
                  enabled: widget.enabled,
                  canRequestFocus: false,
                  tapTarget: Size(size.height, 0),
                  onPressed: () => widget.onSearch?.call(_text.text),
                  builder: (context, state) => IntrinsicWidth(
                    child: addon(IIcon(IspaIcons.search, color: state.active ? colors.primaryInk : colors.inkMuted), start: false),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
