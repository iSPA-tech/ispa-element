import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/overlay.dart';
import '../theme/theme.dart';

export '../foundation/overlay.dart' show IspaPlacement;

/// Short hint beside an element. It opens on a long press, on hover with a mouse and on the focus of a keyboard; the tap of the element
/// stays its own. A screen reader reads [text] with the element.
///
/// Contract: packages/contracts/components/tooltip.md
class ITooltip extends StatefulWidget {
  const ITooltip({super.key, required this.text, this.placement = IspaPlacement.top, required this.child});

  final String text;
  final IspaPlacement placement;
  final Widget child;

  @override
  State<ITooltip> createState() => _ITooltipState();
}

class _ITooltipState extends State<ITooltip> {
  bool _open = false;
  Timer? _timer;

  void _set(bool open) {
    _timer?.cancel();
    if (mounted && open != _open) setState(() => _open = open);
  }

  void _hold() {
    if (widget.text.isEmpty) return;
    HapticFeedback.selectionClick();
    _set(true);
    _timer = Timer(const Duration(seconds: 3), () => _set(false));
  }

  void _enter() {
    _timer?.cancel();
    if (widget.text.isNotEmpty) _timer = Timer(const Duration(milliseconds: 100), () => _set(true));
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    return Actions(
      actions: {if (_open) DismissIntent: CallbackAction<DismissIntent>(onInvoke: (_) => _set(false))},
      child: IspaAnchored(
        open: _open,
        placement: widget.placement,
        gap: 6,
        onDismiss: () => _set(false),
        // The child carries the text, so the drawing of it says nothing.
        panel: (context) => ExcludeSemantics(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 320),
            child: DecoratedBox(
              decoration: BoxDecoration(color: theme.colors.ink, borderRadius: BorderRadius.circular(6), boxShadow: theme.shadow),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                child: Text(
                  widget.text,
                  style: theme.text(13, weight: FontWeight.w500, color: theme.colors.surface, height: 1.4),
                ),
              ),
            ),
          ),
        ),
        child: MouseRegion(
          onEnter: (_) => _enter(),
          onExit: (_) => _set(false),
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onFocusChange: (focused) {
              if (!focused) {
                _set(false);
              } else if (FocusManager.instance.highlightMode == FocusHighlightMode.traditional && widget.text.isNotEmpty) {
                _set(true);
              }
            },
            child: GestureDetector(
              excludeFromSemantics: true,
              onLongPress: _hold,
              child: MergeSemantics(
                child: Semantics(tooltip: widget.text, child: widget.child),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
