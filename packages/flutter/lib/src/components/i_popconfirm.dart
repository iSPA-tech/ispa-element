import 'dart:async';

import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../theme/theme.dart';
import 'i_button.dart';

/// Small confirmation in a sheet from the bottom, with a question and two wide buttons.
///
/// [builder] draws the element that asks and gets the callback that opens the question:
/// `builder: (context, open) => IButton(onPressed: open, child: const Text('Delete'))`.
///
/// Contract: packages/contracts/components/popconfirm.md
class IPopconfirm extends StatelessWidget {
  const IPopconfirm({
    super.key,
    required this.title,
    this.description,
    this.onConfirm,
    this.onCancel,
    this.okText,
    this.cancelText,
    this.danger = false,
    this.okEnabled = true,
    this.disabled = false,
    this.icon,
    required this.builder,
  });

  /// The question.
  final String title;

  /// One more line under the question.
  final String? description;

  /// A returned future keeps OK busy until it ends. The sheet closes then, also when it failed.
  final FutureOr<void> Function()? onConfirm;

  /// The Cancel button. A tap beside the sheet or the back gesture only closes.
  final VoidCallback? onCancel;
  final String? okText;
  final String? cancelText;

  /// OK destroys something: red.
  final bool danger;
  final bool okEnabled;

  /// The callback of [builder] opens nothing.
  final bool disabled;
  final Widget? icon;
  final Widget Function(BuildContext context, VoidCallback open) builder;

  @override
  Widget build(BuildContext context) => builder(context, () {
    if (disabled) return;
    showIspaPanel<void>(context, label: title, builder: (_) => _Question(this));
  });
}

class _Question extends StatefulWidget {
  const _Question(this.ask);

  final IPopconfirm ask;

  @override
  State<_Question> createState() => _QuestionState();
}

class _QuestionState extends State<_Question> {
  bool _busy = false;

  Future<void> _confirm() async {
    if (_busy) return;
    final route = ModalRoute.of(context)!;
    final result = widget.ask.onConfirm?.call() as Object?;
    if (result is Future) {
      setState(() => _busy = true);
      try {
        await result;
      } catch (_) {
        // The app reports its own error. The question was answered, so the sheet closes either way.
      }
    }
    // Closed while it waited: there is nothing left to close.
    if (mounted && route.isCurrent) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final ask = widget.ask;
    return IspaSheet(
      footer: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 4,
        children: [
          IButton(
            block: true,
            variant: ask.danger ? IButtonVariant.danger : IButtonVariant.primary,
            autofocus: true,
            loading: _busy,
            onPressed: ask.okEnabled ? _confirm : null,
            child: Text(ask.okText ?? texts('ispa.popconfirm.ok', 'OK')),
          ),
          IButton(
            block: true,
            onPressed: _busy
                ? null
                : () {
                    Navigator.of(context).pop();
                    ask.onCancel?.call();
                  },
            child: Text(ask.cancelText ?? texts('ispa.popconfirm.cancel', 'Cancel')),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          IconTheme(
            data: IconThemeData(size: 24, color: ask.danger ? theme.colors.danger : theme.colors.warning),
            child: ask.icon ?? IIcon(IspaIcons.status('warning')),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 4,
              children: [
                Semantics(
                  header: true,
                  child: Text(ask.title, style: theme.text(17, weight: FontWeight.w600, height: 1.4)),
                ),
                if (ask.description case final description?) Text(description, style: theme.text(15, color: theme.colors.inkMuted)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
