import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import 'pressable.dart';

/// The text input inside every field: [EditableText] with the gestures, the handles, the menu and the placeholder. It draws no box.
///
/// iOS shows the menu of the system where it can; Android, and older iOS versions, get [IspaTextMenu].
class IspaEditable extends StatefulWidget {
  const IspaEditable({
    super.key,
    required this.controller,
    required this.focusNode,
    required this.style,
    this.placeholder,
    this.enabled = true,
    this.readOnly = false,
    this.obscureText = false,
    this.autofocus = false,
    this.autocorrect = true,
    this.enableSuggestions = true,
    this.showCursor,
    this.keyboardType,
    this.textInputAction,
    this.textCapitalization = TextCapitalization.none,
    this.textAlign = TextAlign.start,
    this.minLines,
    this.maxLines = 1,
    this.inputFormatters,
    this.autofillHints,
    this.onChanged,
    this.onSubmitted,
    this.onEditingComplete,
    this.onTapOutside,
    this.onTap,
    this.scrollPadding = const EdgeInsets.all(20),
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final TextStyle style;
  final String? placeholder;
  final bool enabled;
  final bool readOnly;
  final bool obscureText;
  final bool autofocus;
  final bool autocorrect;
  final bool enableSuggestions;
  final bool? showCursor;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final TextCapitalization textCapitalization;
  final TextAlign textAlign;
  final int? minLines;

  /// Null grows without end.
  final int? maxLines;
  final List<TextInputFormatter>? inputFormatters;
  final Iterable<String>? autofillHints;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final VoidCallback? onEditingComplete;
  final TapRegionCallback? onTapOutside;
  final VoidCallback? onTap;
  final EdgeInsets scrollPadding;

  @override
  State<IspaEditable> createState() => _IspaEditableState();
}

class _Gestures extends TextSelectionGestureDetectorBuilder {
  _Gestures(this.state) : super(delegate: state);

  final _IspaEditableState state;

  @override
  void onUserTap() => state.widget.onTap?.call();
}

class _IspaEditableState extends State<IspaEditable> implements TextSelectionGestureDetectorBuilderDelegate {
  @override
  final GlobalKey<EditableTextState> editableTextKey = GlobalKey<EditableTextState>();
  @override
  bool get forcePressEnabled => defaultTargetPlatform == TargetPlatform.iOS;
  @override
  bool get selectionEnabled => widget.enabled;

  late final _gestures = _Gestures(this);
  bool _handles = false;

  static bool get _apple => defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.macOS;
  static bool get _touch =>
      defaultTargetPlatform == TargetPlatform.iOS ||
      defaultTargetPlatform == TargetPlatform.android ||
      defaultTargetPlatform == TargetPlatform.fuchsia;

  @override
  void initState() {
    super.initState();
    widget.focusNode.addListener(_onFocus);
  }

  @override
  void didUpdateWidget(IspaEditable old) {
    super.didUpdateWidget(old);
    if (old.focusNode != widget.focusNode) {
      old.focusNode.removeListener(_onFocus);
      widget.focusNode.addListener(_onFocus);
    }
  }

  @override
  void dispose() {
    widget.focusNode.removeListener(_onFocus);
    super.dispose();
  }

  // The selection is only drawn while the field has the focus.
  void _onFocus() => setState(() {});

  bool _wantsHandles(SelectionChangedCause? cause) {
    if (!_gestures.shouldShowSelectionToolbar || !_gestures.shouldShowSelectionHandles) return false;
    if (cause == SelectionChangedCause.keyboard || !widget.enabled) return false;
    if (widget.readOnly && widget.controller.selection.isCollapsed) return false;
    return cause == SelectionChangedCause.longPress ||
        cause == SelectionChangedCause.stylusHandwriting ||
        widget.controller.text.isNotEmpty;
  }

  void _onSelection(TextSelection selection, SelectionChangedCause? cause) {
    final handles = _wantsHandles(cause);
    if (handles != _handles) setState(() => _handles = handles);
    if (cause == SelectionChangedCause.longPress) editableTextKey.currentState?.bringIntoView(selection.extent);
    if (!_touch && cause == SelectionChangedCause.drag) editableTextKey.currentState?.hideToolbar();
  }

  Widget _menu(BuildContext context, EditableTextState state) {
    if (defaultTargetPlatform == TargetPlatform.iOS && SystemContextMenu.isSupportedByField(state)) {
      return SystemContextMenu.editableText(editableTextState: state);
    }
    return IspaTextMenu(anchors: state.contextMenuAnchors, items: state.contextMenuButtonItems);
  }

  @override
  Widget build(BuildContext context) {
    final colors = IspaTheme.of(context).colors;
    final focused = widget.focusNode.hasFocus;
    final multiline = widget.maxLines != 1;
    final editable = RepaintBoundary(
      child: EditableText(
        key: editableTextKey,
        controller: widget.controller,
        focusNode: widget.focusNode,
        style: widget.style,
        strutStyle: StrutStyle.fromTextStyle(widget.style, forceStrutHeight: !multiline),
        readOnly: widget.readOnly || !widget.enabled,
        showCursor: widget.showCursor,
        obscureText: widget.obscureText,
        autofocus: widget.autofocus,
        autocorrect: widget.autocorrect && !widget.obscureText,
        enableSuggestions: widget.enableSuggestions && !widget.obscureText,
        keyboardType: widget.keyboardType ?? (multiline ? TextInputType.multiline : TextInputType.text),
        textInputAction: widget.textInputAction,
        textCapitalization: widget.textCapitalization,
        textAlign: widget.textAlign,
        minLines: widget.minLines,
        maxLines: widget.maxLines,
        inputFormatters: widget.inputFormatters,
        autofillHints: widget.enabled ? widget.autofillHints : null,
        keyboardAppearance: IspaTheme.of(context).brightness,
        cursorColor: colors.primaryInk,
        backgroundCursorColor: colors.inkFaint,
        cursorWidth: 2,
        cursorRadius: const Radius.circular(1),
        cursorOpacityAnimates: _apple,
        selectionColor: focused ? colors.primaryInk.withValues(alpha: 0.28) : null,
        selectionControls: _touch ? IspaTextHandles(colors.primaryInk) : null,
        showSelectionHandles: _handles,
        rendererIgnoresPointer: true,
        mouseCursor: MouseCursor.defer,
        scrollPadding: widget.scrollPadding,
        onChanged: widget.onChanged,
        onSubmitted: widget.onSubmitted,
        onEditingComplete: widget.onEditingComplete,
        onTapOutside: widget.onTapOutside,
        onSelectionChanged: _onSelection,
        onSelectionHandleTapped: () {
          if (widget.controller.selection.isCollapsed) editableTextKey.currentState?.toggleToolbar();
        },
        contextMenuBuilder: _menu,
      ),
    );
    return MouseRegion(
      cursor: widget.enabled ? SystemMouseCursors.text : MouseCursor.defer,
      child: IgnorePointer(
        ignoring: !widget.enabled,
        child: _gestures.buildGestureDetector(
          behavior: HitTestBehavior.translucent,
          child: Stack(
            children: [
              if (widget.placeholder case final placeholder?)
                Positioned.fill(
                  child: ListenableBuilder(
                    listenable: widget.controller,
                    // The screen reader gets the placeholder as the hint of the field.
                    builder: (context, _) => ExcludeSemantics(
                      child: Visibility(
                        visible: widget.controller.text.isEmpty,
                        child: Text(
                          placeholder,
                          style: widget.style.copyWith(color: colors.inkFaint),
                          textAlign: widget.textAlign,
                          strutStyle: StrutStyle.fromTextStyle(widget.style, forceStrutHeight: !multiline),
                          maxLines: multiline ? null : 1,
                          overflow: multiline ? TextOverflow.clip : TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                  ),
                ),
              editable,
            ],
          ),
        ),
      ),
    );
  }
}

/// The room of a field around its text: a tap there starts the typing as well. The [IspaEditable] with [focusNode] stands in [child].
class IspaEditableArea extends StatelessWidget {
  const IspaEditableArea({super.key, required this.focusNode, this.enabled = true, required this.child});

  final FocusNode focusNode;
  final bool enabled;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    // Not requestFocus: that does not bring back a keyboard which the back button of Android has hidden.
    final type = enabled ? () => focusNode.context?.findAncestorStateOfType<EditableTextState>()?.requestKeyboard() : null;
    return TextFieldTapRegion(
      // One node for the field, as large as this: a finger that looks for it with a screen reader does not have to hit the line of text.
      child: Semantics(
        container: true,
        onTap: type,
        child: GestureDetector(behavior: HitTestBehavior.opaque, excludeFromSemantics: true, onTap: type, child: child),
      ),
    );
  }
}

/// The two handles of a selection: a drop on Android, a pin on iOS.
class IspaTextHandles extends TextSelectionControls with TextSelectionHandleControls {
  IspaTextHandles(this.color);

  final Color color;

  static const _drop = 22.0;
  static const _ball = 6.0;
  static bool get _pin => defaultTargetPlatform == TargetPlatform.iOS;

  @override
  Size getHandleSize(double textLineHeight) => _pin ? Size(_ball * 2, textLineHeight + _ball * 2 - 1.5) : const Size.square(_drop);

  @override
  Offset getHandleAnchor(TextSelectionHandleType type, double textLineHeight) {
    final size = getHandleSize(textLineHeight);
    if (_pin) {
      return switch (type) {
        TextSelectionHandleType.left => Offset(size.width / 2, size.height),
        TextSelectionHandleType.right => Offset(size.width / 2, size.height - 2 * _ball + 1.5),
        TextSelectionHandleType.collapsed => Offset(size.width / 2, textLineHeight + (size.height - textLineHeight) / 2),
      };
    }
    return switch (type) {
      TextSelectionHandleType.collapsed => const Offset(_drop / 2, -4),
      TextSelectionHandleType.left => const Offset(_drop, 0),
      TextSelectionHandleType.right => Offset.zero,
    };
  }

  @override
  Widget buildHandle(BuildContext context, TextSelectionHandleType type, double textLineHeight, [VoidCallback? onTap]) {
    if (_pin) {
      final size = getHandleSize(textLineHeight);
      // A caret on iOS has no handle, only a place to drag.
      if (type == TextSelectionHandleType.collapsed) return SizedBox.fromSize(size: size);
      final handle = CustomPaint(size: size, painter: _PinPainter(color));
      return type == TextSelectionHandleType.left ? handle : Transform.rotate(angle: math.pi, child: handle);
    }
    final handle = SizedBox.square(
      dimension: _drop,
      child: CustomPaint(
        painter: _DropPainter(color),
        child: GestureDetector(onTap: onTap, behavior: HitTestBehavior.translucent),
      ),
    );
    return switch (type) {
      TextSelectionHandleType.left => Transform.rotate(angle: math.pi / 2, child: handle),
      TextSelectionHandleType.right => handle,
      TextSelectionHandleType.collapsed => Transform.rotate(angle: math.pi / 4, child: handle),
    };
  }

  // The same controls for the same colour, or every build would draw the handles anew.
  @override
  bool operator ==(Object other) => other is IspaTextHandles && other.color == color;
  @override
  int get hashCode => color.hashCode;
}

/// A circle whose upper left quarter is a square: the tip.
class _DropPainter extends CustomPainter {
  const _DropPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final radius = size.width / 2;
    canvas.drawPath(
      Path()
        ..addOval(Offset.zero & size)
        ..addRect(Rect.fromLTWH(0, 0, radius, radius)),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_DropPainter old) => old.color != color;
}

class _PinPainter extends CustomPainter {
  const _PinPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    const ball = IspaTextHandles._ball;
    canvas.drawPath(
      Path()
        ..addOval(Rect.fromCircle(center: const Offset(ball, ball), radius: ball))
        ..addRect(Rect.fromLTRB(ball - 1, 2 * ball - 1.5, ball + 1, size.height)),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_PinPainter old) => old.color != color;
}

/// The menu over a selection: cut, copy, paste and what else the system offers. It scrolls sideways when it is wider than the screen.
class IspaTextMenu extends StatelessWidget {
  const IspaTextMenu({super.key, required this.anchors, required this.items});

  final TextSelectionToolbarAnchors anchors;
  final List<ContextMenuButtonItem> items;

  static String _label(BuildContext context, ContextMenuButtonItem item) {
    if (item.label case final label?) return label;
    final texts = WidgetsLocalizations.of(context);
    return switch (item.type) {
      ContextMenuButtonType.cut => texts.cutButtonLabel,
      ContextMenuButtonType.copy => texts.copyButtonLabel,
      ContextMenuButtonType.paste => texts.pasteButtonLabel,
      ContextMenuButtonType.selectAll => texts.selectAllButtonLabel,
      ContextMenuButtonType.lookUp => texts.lookUpButtonLabel,
      ContextMenuButtonType.searchWeb => texts.searchWebButtonLabel,
      ContextMenuButtonType.share => texts.shareButtonLabel,
      _ => '',
    };
  }

  @override
  Widget build(BuildContext context) {
    const edge = 8.0;
    const gap = 8.0;
    final shown = [
      for (final item in items)
        if (_label(context, item).isNotEmpty) item,
    ];
    if (shown.isEmpty) return const SizedBox.shrink();
    final theme = IspaTheme.of(context);
    final top = MediaQuery.paddingOf(context).top + edge;
    final offset = Offset(edge, top);
    final above = anchors.primaryAnchor - offset - const Offset(0, gap);
    // Below the selection the menu has to leave room for the handles.
    final below = (anchors.secondaryAnchor ?? anchors.primaryAnchor) - offset + const Offset(0, IspaTextHandles._drop + 2);
    return Padding(
      padding: EdgeInsets.fromLTRB(edge, top, edge, edge),
      child: CustomSingleChildLayout(
        delegate: TextSelectionToolbarLayoutDelegate(anchorAbove: above, anchorBelow: below),
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: theme.colors.surface,
            borderRadius: BorderRadius.circular(theme.radius),
            border: Border.all(color: theme.colors.border),
            boxShadow: theme.shadow,
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(theme.radius),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final item in shown)
                    Semantics(
                      button: true,
                      child: IspaPressable(
                        onPressed: item.onPressed,
                        enabled: item.onPressed != null,
                        canRequestFocus: false,
                        builder: (context, state) => ColoredBox(
                          color: state.active ? theme.colors.surfaceSunken : theme.colors.surface,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                            child: Text(_label(context, item), style: theme.text(14, weight: FontWeight.w500)),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
