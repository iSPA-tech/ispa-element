import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/text.dart';
import '../foundation/editable.dart';
import '../foundation/field.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// Multi-line text field that can grow with its text and show a character count.
///
/// Contract: packages/contracts/components/textarea.md
class ITextarea extends StatefulWidget {
  const ITextarea({
    super.key,
    this.controller,
    this.initialValue,
    this.focusNode,
    this.label,
    this.placeholder,
    this.rows = 2,
    this.autoSize = false,
    this.minRows,
    this.maxRows,
    this.size = IspaSize.base,
    this.status,
    this.enabled = true,
    this.readOnly = false,
    this.required,
    this.autofocus = false,
    this.showCount = false,
    this.maxLength,
    this.textCapitalization = TextCapitalization.sentences,
    this.onChanged,
    this.onTapOutside,
  }) : assert(controller == null || initialValue == null, 'Give the text to the controller.'),
       assert(rows > 0);

  /// Null keeps the text in the field, starting with [initialValue].
  final TextEditingController? controller;
  final String? initialValue;
  final FocusNode? focusNode;

  /// What a screen reader says, for a field without a form item around it.
  final String? label;
  final String? placeholder;

  /// The height in lines of a field that does not grow. More text scrolls.
  final int rows;

  /// The field grows with its text, from [minRows] (or [rows]) up to [maxRows] (or without end).
  final bool autoSize;
  final int? minRows;
  final int? maxRows;
  final IspaSize size;
  final IspaStatus? status;
  final bool enabled;
  final bool readOnly;
  final bool? required;
  final bool autofocus;
  final bool showCount;

  /// The most characters, as a person counts them. More cannot be typed.
  final int? maxLength;
  final TextCapitalization textCapitalization;
  final ValueChanged<String>? onChanged;
  final TapRegionCallback? onTapOutside;

  @override
  State<ITextarea> createState() => _ITextareaState();
}

class _ITextareaState extends State<ITextarea> {
  TextEditingController? _ownText;
  FocusNode? _ownFocus;
  TextEditingController get _text => widget.controller ?? (_ownText ??= TextEditingController(text: widget.initialValue));
  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode(debugLabel: 'ITextarea'));
  bool _hovered = false;

  @override
  void dispose() {
    _ownText?.dispose();
    _ownFocus?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final field = IspaField.of(context, label: widget.label, status: widget.status, required: widget.required);
    final size = widget.size;
    final min = widget.autoSize ? widget.minRows ?? widget.rows : widget.rows;
    final max = widget.autoSize ? widget.maxRows : widget.rows;

    final box = IspaEditableArea(
      focusNode: _focus,
      enabled: widget.enabled,
      child: MouseRegion(
        onEnter: (_) => setState(() => _hovered = true),
        onExit: (_) => setState(() => _hovered = false),
        child: ListenableBuilder(
          listenable: _focus,
          builder: (context, input) => IspaFieldBox(
            size: size,
            status: field.status,
            enabled: widget.enabled,
            focused: _focus.hasFocus,
            hovered: _hovered,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [Expanded(child: input!)],
          ),
          child: Semantics(
            label: field.label,
            hint: field.message ?? (widget.placeholder == field.label ? null : widget.placeholder),
            isRequired: field.required ? true : null,
            validationResult: field.validation,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: IspaEditable(
                controller: _text,
                focusNode: _focus,
                style: theme.text(size.fontSize, color: widget.enabled ? colors.ink : colors.inkFaint, height: 1.4),
                placeholder: widget.placeholder,
                enabled: widget.enabled,
                readOnly: widget.readOnly,
                autofocus: widget.autofocus,
                textCapitalization: widget.textCapitalization,
                textInputAction: TextInputAction.newline,
                keyboardType: TextInputType.multiline,
                minLines: max != null && max < min ? max : min,
                maxLines: max,
                inputFormatters: [if (widget.maxLength case final max?) LengthLimitingTextInputFormatter(max)],
                onChanged: (text) {
                  widget.onChanged?.call(text);
                  field.changed?.call();
                },
                onTapOutside: widget.onTapOutside,
              ),
            ),
          ),
        ),
      ),
    );
    if (!widget.showCount) return box;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        box,
        Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Align(
            alignment: AlignmentDirectional.centerEnd,
            child: ListenableBuilder(
              listenable: _text,
              builder: (context, _) => Text(
                widget.maxLength == null ? '${countText(_text.text)}' : '${countText(_text.text)} / ${widget.maxLength}',
                style: theme.text(12, color: colors.inkFaint, tabular: true),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
