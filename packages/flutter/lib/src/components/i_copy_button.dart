import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';

/// A button that copies a text to the clipboard, then says so for a moment with a check and a spoken confirmation.
///
/// Contract: packages/contracts/components/copy-button.md
class ICopyButton extends StatefulWidget {
  const ICopyButton({
    super.key,
    required this.value,
    this.variant = IButtonVariant.neutral,
    this.size = IspaSize.sm,
    this.label,
    this.copiedLabel,
    this.failedLabel,
    this.timeout = const Duration(milliseconds: 2000),
    this.disabled = false,
    this.onCopy,
    this.onError,
    this.child,
  });

  /// The text to copy. An empty one is a failure, and the clipboard stays as it was.
  final String value;
  final IButtonVariant variant;
  final IspaSize size;

  /// The visible text and the name for a screen reader.
  final String? label;
  final String? copiedLabel;
  final String? failedLabel;

  /// How long the copied state stays.
  final Duration timeout;
  final bool disabled;
  final ValueChanged<String>? onCopy;
  final VoidCallback? onError;

  /// Takes the place of the visible label.
  final Widget? child;

  @override
  State<ICopyButton> createState() => _ICopyButtonState();
}

class _ICopyButtonState extends State<ICopyButton> {
  /// Null is idle, true copied, false failed.
  bool? _ok;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _copy() async {
    final text = widget.value;
    var ok = text.isNotEmpty;
    if (ok) {
      try {
        await Clipboard.setData(ClipboardData(text: text));
      } on PlatformException {
        ok = false;
      }
    }
    if (!mounted) return;
    _timer?.cancel();
    _timer = Timer(widget.timeout, () => setState(() => _ok = null));
    setState(() => _ok = ok);
    ok ? widget.onCopy?.call(text) : widget.onError?.call();
  }

  @override
  Widget build(BuildContext context) {
    final texts = IspaTheme.textsOf(context);
    final label = switch (_ok) {
      null => widget.label ?? texts('ispa.copy-button.copy', 'Copy'),
      true => widget.copiedLabel ?? texts('ispa.copy-button.copied', 'Copied'),
      false => widget.failedLabel ?? texts('ispa.copy-button.failed', 'Copy failed, select the text'),
    };
    final icon = switch (_ok) {
      null => IspaIcons.copy,
      true => IspaIcons.check,
      false => IspaIcons.close,
    };
    final button = IButton(
      variant: widget.variant,
      size: widget.size,
      onPressed: widget.disabled ? null : _copy,
      semanticLabel: widget.child == null ? null : label,
      icon: AnimatedSwitcher(
        duration: IspaTheme.durationOf(context, (m) => m.fast),
        child: IIcon(icon, key: ValueKey(_ok), color: _ok == false ? IspaTheme.of(context).colors.dangerInk : null),
      ),
      child: widget.child ?? Text(label),
    );
    // The button becomes a live region when it has something to announce. A disabled one never has.
    return widget.disabled
        ? button
        : MergeSemantics(
            child: Semantics(liveRegion: _ok != null, child: button),
          );
  }
}
