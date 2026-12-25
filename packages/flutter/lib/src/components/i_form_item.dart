import 'package:flutter/widgets.dart';

import '../foundation/field.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// A label, its control, and the lines under it. The control inside takes its name, its message and its error state from here.
///
/// Contract: packages/contracts/components/form-item.md
class IFormItem extends StatefulWidget {
  const IFormItem({
    super.key,
    this.label,
    this.required = false,
    this.error,
    this.help,
    this.extra,
    this.status,
    this.horizontal = false,
    this.labelWidth = 128,
    required this.child,
  });

  final String? label;

  /// Shows the star and says so to the control. It checks nothing.
  final bool required;

  /// The message under the control; it also marks the control.
  final String? error;

  /// A line under the control, replaced by [error].
  final String? help;

  /// A grey line under that.
  final String? extra;

  /// Null is [IspaStatus.error] when there is an [error].
  final IspaStatus? status;

  /// The label beside the control where the item is at least 480 wide. Narrower, it stays above.
  final bool horizontal;
  final double labelWidth;
  final Widget child;

  @override
  State<IFormItem> createState() => _IFormItemState();
}

class _IFormItemState extends State<IFormItem> {
  /// The control reads the label itself, so the label is no text of its own for a screen reader.
  bool _claimed = false;

  void _claim() {
    if (_claimed) return;
    _claimed = true;
    // The control calls this while it is built.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) setState(() {});
    });
  }

  String? _given(String? text) => text == null || text.isEmpty ? null : text;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final error = _given(widget.error);
    final help = _given(widget.help);
    final extra = _given(widget.extra);
    final status = widget.status ?? (error == null ? null : IspaStatus.error);
    final message = error ?? help;
    final spoken = [?message, ?extra].join('. ');

    final label = _given(widget.label) == null
        ? null
        : ExcludeSemantics(
            excluding: _claimed,
            child: Text.rich(
              TextSpan(
                children: [
                  if (widget.required)
                    TextSpan(
                      text: '* ',
                      semanticsLabel: '',
                      style: TextStyle(color: colors.dangerInk),
                    ),
                  TextSpan(text: widget.label),
                ],
              ),
              style: theme.text(15, weight: FontWeight.w500, height: 1.4),
            ),
          );
    final body = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IspaFieldScope(
          label: _given(widget.label),
          message: _given(spoken),
          status: status,
          required: widget.required,
          claim: _claim,
          child: widget.child,
        ),
        if (message != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Semantics(
              // An error that appears is read at once.
              liveRegion: error != null,
              child: Text(
                message,
                style: theme.text(
                  13,
                  height: 1.4,
                  color: switch (status) {
                    IspaStatus.error => colors.dangerInk,
                    IspaStatus.warning => colors.warningInk,
                    IspaStatus.success => colors.successInk,
                    null => colors.inkMuted,
                  },
                ),
              ),
            ),
          ),
        if (extra != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(extra, style: theme.text(13, height: 1.4, color: colors.inkMuted)),
          ),
      ],
    );
    if (label == null) return body;
    Widget above() => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(padding: const EdgeInsets.only(bottom: 6), child: label),
        body,
      ],
    );
    if (!widget.horizontal) return above();
    return LayoutBuilder(
      builder: (context, constraints) => constraints.maxWidth < 480
          ? above()
          : Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: widget.labelWidth,
                  child: Padding(padding: const EdgeInsetsDirectional.only(top: 11, end: 12), child: label),
                ),
                Expanded(child: body),
              ],
            ),
    );
  }
}
