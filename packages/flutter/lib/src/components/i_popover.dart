import 'dart:ui' show SemanticsRole;

import 'package:flutter/widgets.dart';

import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';

export '../foundation/overlay.dart' show IspaPlacement;

/// Panel with a title and content that opens beside an element on a tap. A tap elsewhere, the back gesture and Escape close it.
///
/// [child] is only drawn: the popover takes the tap, so a button given as the child needs some `onPressed` to look enabled.
///
/// Contract: packages/contracts/components/popover.md
class IPopover extends StatefulWidget {
  const IPopover({
    super.key,
    this.title,
    required this.content,
    this.placement = IspaPlacement.top,
    this.open,
    this.onOpenChange,
    required this.child,
  });

  final String? title;
  final Widget content;
  final IspaPlacement placement;

  /// Null lets the popover open and close by itself.
  final bool? open;
  final ValueChanged<bool>? onOpenChange;
  final Widget child;

  @override
  State<IPopover> createState() => _IPopoverState();
}

class _IPopoverState extends State<IPopover> {
  bool _inner = false;

  bool get _open => widget.open ?? _inner;

  void _set(bool open) {
    if (open == _open) return;
    setState(() => _inner = open);
    widget.onOpenChange?.call(open);
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    return PopScope<Object?>(
      canPop: !_open,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _set(false);
      },
      child: Actions(
        actions: {if (_open) DismissIntent: CallbackAction<DismissIntent>(onInvoke: (_) => _set(false))},
        child: IspaAnchored(
          open: _open,
          placement: widget.placement,
          onDismiss: () => _set(false),
          panel: (context) => Semantics(
            role: SemanticsRole.dialog,
            container: true,
            explicitChildNodes: true,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: theme.colors.surface,
                borderRadius: BorderRadius.circular(theme.radius),
                border: Border.all(color: theme.colors.border),
                boxShadow: theme.shadow,
              ),
              child: ConstrainedBox(
                constraints: BoxConstraints(minWidth: widget.title == null ? 0 : 177),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(12),
                  child: IntrinsicWidth(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (widget.title case final title?)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Semantics(
                              header: true,
                              child: Text(title, style: theme.text(15, weight: FontWeight.w600)),
                            ),
                          ),
                        widget.content,
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          // The child's own press and focus are taken away, so the press is said here.
          child: MergeSemantics(
            child: Semantics(
              button: true,
              expanded: _open,
              onTap: () => _set(!_open),
              child: IspaPressable(
                excludeFromSemantics: true,
                onPressed: () => _set(!_open),
                builder: (context, state) => IspaFocusRing(
                  visible: state.focused,
                  radius: theme.radius,
                  child: Opacity(
                    opacity: state.pressed ? 0.7 : 1,
                    child: IgnorePointer(child: ExcludeFocus(child: widget.child)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
