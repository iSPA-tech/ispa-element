import 'dart:async';
import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/text.dart';
import '../foundation/editable.dart';
import '../foundation/field.dart';
import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

enum _Phase { display, editing, saving }

/// Text that turns into a field when its pencil is pressed, and is saved with the key of the keyboard or the Save button.
///
/// Contract: packages/contracts/components/editable-text.md
class IEditableText extends StatefulWidget {
  const IEditableText({
    super.key,
    required this.value,
    required this.label,
    this.onChanged,
    this.onSave,
    this.onCancel,
    this.placeholder,
    this.maxLength = 0,
    this.required = true,
    this.readOnly = false,
    this.style,
  });

  /// A saved text stays shown until the app gives another one.
  final String value;

  /// The name of the field: it names the field and, in "Edit {label}", the pencil.
  final String label;

  /// The new text was taken: at once, or when [onSave] succeeded.
  final ValueChanged<String>? onChanged;

  /// Saves the text. A returned string is an error message: the field stays open and shows it. So does a future that fails. While a
  /// future runs, the field is busy.
  final FutureOr<String?> Function(String value)? onSave;
  final VoidCallback? onCancel;

  /// Shown, muted, while the text is empty.
  final String? placeholder;

  /// Longest text; 0 means no limit.
  final int maxLength;

  /// An empty text is refused with a message.
  final bool required;

  /// The text without the pencil.
  final bool readOnly;

  /// Of the text, over the style around it: a title, a name.
  final TextStyle? style;

  @override
  State<IEditableText> createState() => _IEditableTextState();
}

class _IEditableTextState extends State<IEditableText> {
  final _draft = TextEditingController();
  final _field = FocusNode(debugLabel: 'IEditableText');
  final _pencil = FocusNode(debugLabel: 'IEditableText pencil');
  late String _current = widget.value;
  _Phase _phase = _Phase.display;

  /// The text of the app and the text on the screen when the edit began.
  late List<String> _origin = [widget.value];

  /// The save that runs. An answer to an older one is dropped.
  Object? _saving;
  String? _message;

  @override
  void didUpdateWidget(IEditableText old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value) {
      _current = widget.value;
      // Another record: what was typed belongs to the one before, and so does the answer to its save. An app that shows the new text early,
      // takes it back when the save failed, or comes only now with what was saved before, still has the same one.
      if (_phase != _Phase.display && !_origin.contains(widget.value) && widget.value != _draft.text.trim()) {
        _phase = _Phase.display;
        _message = null;
      }
    }
    if (widget.readOnly) {
      _phase = _Phase.display;
      _message = null;
    }
  }

  @override
  void dispose() {
    _draft.dispose();
    _field.dispose();
    _pencil.dispose();
    super.dispose();
  }

  void _start() {
    _origin = [widget.value, _current];
    setState(() {
      _draft.value = TextEditingValue(
        text: _current,
        selection: TextSelection(baseOffset: 0, extentOffset: _current.length),
      );
      _message = null;
      _phase = _Phase.editing;
    });
    // The field asks for the focus itself (autofocus).
  }

  void _close({required bool focus}) {
    setState(() {
      _phase = _Phase.display;
      _message = null;
    });
    if (!focus) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _pencil.requestFocus();
    });
  }

  void _accept(String next, {required bool focus}) {
    _current = next;
    widget.onChanged?.call(next);
    _close(focus: focus);
  }

  void _fail(String message) {
    setState(() {
      _message = message;
      _phase = _Phase.editing;
    });
    _field.requestFocus();
  }

  Future<void> _commit({bool fromBlur = false}) async {
    if (_phase != _Phase.editing) return;
    final outcome = editOutcome(_draft.text, _current, widget.required);
    final texts = IspaTheme.textsOf(context);
    if (outcome.kind == EditKind.required) {
      setState(() => _message = texts('ispa.editable-text.required', 'This field cannot be empty'));
      if (!fromBlur) _field.requestFocus();
      return;
    }
    if (outcome.kind == EditKind.unchanged) return _close(focus: !fromBlur);
    final next = outcome.value!;
    final failed = texts('ispa.save-status.error', 'Could not save');
    final result = widget.onSave?.call(next);
    if (result is! Future<String?>) {
      if (result != null && result.isNotEmpty) return _fail(result);
      return _accept(next, focus: !fromBlur);
    }
    setState(() {
      _message = null;
      _phase = _Phase.saving;
    });
    _saving = result;
    String? error;
    try {
      error = await result;
    } catch (_) {
      error = failed;
    }
    if (!mounted || _phase != _Phase.saving || _saving != result) return;
    if (error != null && error.isNotEmpty) return _fail(error);
    // Somebody who went elsewhere while it saved is not pulled back.
    final primary = FocusManager.instance.primaryFocus;
    _accept(next, focus: _field.hasFocus || primary == null || primary is FocusScopeNode);
  }

  void _cancel() {
    if (_phase != _Phase.editing) return;
    _close(focus: true);
    widget.onCancel?.call();
  }

  // Leaving the field and its two buttons saves, but only a changed text. An app in the background does not.
  void _left(bool focused) {
    if (focused || !mounted || _phase != _Phase.editing) return;
    final state = WidgetsBinding.instance.lifecycleState;
    if (state != null && state != AppLifecycleState.resumed) return;
    _commit(fromBlur: true);
  }

  Widget _button({
    required IspaIconData icon,
    required String label,
    required VoidCallback onPressed,
    FocusNode? focusNode,
    bool filled = false,
    bool busy = false,
    bool inert = false,
    String? spoken,
  }) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final ink = filled ? colors.onPrimary : (inert ? colors.inkFaint : colors.inkMuted);
    return Semantics(
      container: true,
      button: true,
      enabled: !inert && !busy,
      liveRegion: busy,
      label: spoken ?? label,
      child: IspaPressable(
        focusNode: focusNode,
        // Stays in the focus order while it saves, and does nothing.
        onPressed: inert || busy ? () {} : onPressed,
        builder: (context, state) => Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: filled ? (state.active ? colors.primaryHover : colors.primary) : (state.active && !inert ? colors.surfaceSunken : null),
            borderRadius: BorderRadius.circular(theme.radius),
            border: state.focused ? Border.all(color: colors.focus, width: 2) : null,
          ),
          child: busy ? IspaRing(size: 18, color: ink) : IIcon(icon, size: 18, color: ink),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final style = DefaultTextStyle.of(context).style.merge(widget.style);

    if (_phase == _Phase.display) {
      final empty = _current.isEmpty;
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(
            child: Text(empty ? widget.placeholder ?? '' : _current, style: empty ? style.copyWith(color: colors.inkMuted) : style),
          ),
          if (!widget.readOnly)
            _button(
              icon: IspaIcons.pencil,
              label: texts('ispa.editable-text.edit', 'Edit {label}', {'label': widget.label}),
              focusNode: _pencil,
              onPressed: _start,
            ),
        ],
      );
    }

    final saving = _phase == _Phase.saving;
    final invalid = _message != null;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextFieldTapRegion(
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onFocusChange: _left,
            onKeyEvent: (node, event) {
              if (event.logicalKey != LogicalKeyboardKey.escape || event is! KeyDownEvent || _phase != _Phase.editing) {
                return KeyEventResult.ignored;
              }
              _cancel();
              return KeyEventResult.handled;
            },
            child: Row(
              children: [
                Expanded(
                  child: IspaEditableArea(
                    focusNode: _field,
                    child: ListenableBuilder(
                      listenable: _field,
                      builder: (context, input) => IspaFieldBox(
                        size: IspaSize.sm,
                        status: invalid ? IspaStatus.error : null,
                        enabled: !saving,
                        focused: _field.hasFocus,
                        children: [Expanded(child: input!)],
                      ),
                      child: Semantics(
                        label: widget.label,
                        hint: _message ?? widget.placeholder,
                        validationResult: invalid ? SemanticsValidationResult.invalid : SemanticsValidationResult.none,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: IspaEditable(
                            controller: _draft,
                            focusNode: _field,
                            autofocus: true,
                            style: style.copyWith(color: colors.ink, height: 1.4),
                            placeholder: widget.placeholder,
                            readOnly: saving,
                            textInputAction: TextInputAction.done,
                            inputFormatters: [if (widget.maxLength > 0) LengthLimitingTextInputFormatter(widget.maxLength)],
                            // Keeps the focus: the save decides where it goes.
                            onEditingComplete: () {},
                            onSubmitted: (_) => _commit(),
                            onTapOutside: (_) => _field.unfocus(),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 4),
                _button(
                  icon: IspaIcons.check,
                  label: texts('ispa.editable-text.save', 'Save'),
                  spoken: saving ? texts('ispa.editable-text.saving', 'Saving…') : null,
                  filled: true,
                  busy: saving,
                  onPressed: _commit,
                ),
                _button(icon: IspaIcons.close, label: texts('ispa.editable-text.cancel', 'Cancel'), inert: saving, onPressed: _cancel),
              ],
            ),
          ),
        ),
        if (_message case final message?)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Semantics(
              liveRegion: true,
              child: Text(message, style: theme.text(13, height: 1.4, color: colors.dangerInk)),
            ),
          ),
      ],
    );
  }
}
