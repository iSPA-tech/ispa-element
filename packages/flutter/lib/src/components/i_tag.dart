import 'package:flutter/widgets.dart';

import '../core/color.dart';
import '../theme/theme.dart';
import 'i_badge.dart';

/// The colours of a tag: the states, then the palette names. `neutral` is the `default` of the contract.
enum ITagTone {
  neutral,
  success,
  processing,
  warning,
  error,
  magenta,
  pink,
  red,
  volcano,
  orange,
  gold,
  yellow,
  lime,
  green,
  cyan,
  blue,
  geekblue,
  purple,
  none,
}

/// Small label for a category or a state, in a preset or a custom colour, with an optional close button.
///
/// Contract: packages/contracts/components/tag.md
class ITag extends StatefulWidget {
  const ITag({
    super.key,
    required this.child,
    this.tone = ITagTone.neutral,
    this.color,
    this.closable = false,
    this.bordered = true,
    this.icon,
    this.onClose,
    this.canClose,
  });

  final Widget child;
  final ITagTone tone;

  /// An opaque colour of your own as the fill, in place of [tone]. The text is black or white, whichever reads better on it. A colour with
  /// an alpha part is not used.
  final Color? color;
  final bool closable;
  final bool bordered;
  final Widget? icon;

  /// The close button was pressed and the tag is gone.
  final VoidCallback? onClose;

  /// Asked before the tag goes away. False keeps it, for example while a request runs.
  final bool Function()? canClose;

  @override
  State<ITag> createState() => _ITagState();
}

class _ITagState extends State<ITag> {
  bool _closed = false;

  void _close() {
    if (widget.canClose?.call() == false) return;
    setState(() => _closed = true);
    widget.onClose?.call();
  }

  @override
  Widget build(BuildContext context) {
    if (_closed) return const SizedBox.shrink();
    final theme = IspaTheme.of(context);
    final c = theme.colors;
    const clear = Color(0x00000000);
    final custom = widget.color;
    final Color fill, ink, edge;
    if (custom != null && custom.a == 1) {
      (fill, ink, edge) = (custom, tagFill(custom), custom);
    } else {
      (fill, ink, edge) = switch (widget.tone) {
        ITagTone.neutral => (c.surfaceSunken, c.ink, c.border),
        ITagTone.success => (c.successSoft, c.successInk, c.success.withValues(alpha: 0.25)),
        ITagTone.processing => (c.infoSoft, c.infoInk, c.info.withValues(alpha: 0.25)),
        ITagTone.warning => (c.warningSoft, c.warningInk, c.warning.withValues(alpha: 0.25)),
        ITagTone.error => (c.dangerSoft, c.dangerInk, c.danger.withValues(alpha: 0.25)),
        ITagTone.none => (clear, DefaultTextStyle.of(context).style.color ?? c.ink, clear),
        _ => theme.isDark ? ispaTagTones[widget.tone.name]!.dark : ispaTagTones[widget.tone.name]!.light,
      };
    }
    return IspaPill(
      fill: fill,
      edge: widget.bordered ? edge : clear,
      ink: ink,
      minHeight: 26,
      radius: 4,
      padding: 8,
      style: theme.text(13, color: ink, height: 1.25),
      leading: widget.icon,
      closeLabel: widget.closable ? IspaTheme.textsOf(context)('ispa.tag.close', 'Close') : null,
      onClose: _close,
      child: widget.child,
    );
  }
}
