import 'package:flutter/widgets.dart';

import '../foundation/pressable.dart';
import '../theme/theme.dart';

/// Text cut to a number of lines, with a button that shows the rest and takes it back. Text that fits has no button.
///
/// Contract: packages/contracts/components/read-more.md
class IReadMore extends StatefulWidget {
  const IReadMore(this.text, {super.key, this.lines = 3, this.moreLabel, this.lessLabel, this.style});

  final String text;

  /// The lines that show while it is closed.
  final int lines;
  final String? moreLabel;
  final String? lessLabel;
  final TextStyle? style;

  @override
  State<IReadMore> createState() => _IReadMoreState();
}

class _IReadMoreState extends State<IReadMore> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final style = DefaultTextStyle.of(context).style.merge(theme.text(16, height: 1.5)).merge(widget.style);
    return LayoutBuilder(
      builder: (context, constraints) {
        final measure = TextPainter(
          text: TextSpan(
            text: widget.text,
            style: MediaQuery.boldTextOf(context) ? style.copyWith(fontWeight: FontWeight.bold) : style,
          ),
          maxLines: widget.lines,
          textDirection: Directionality.of(context),
          textScaler: MediaQuery.textScalerOf(context),
          locale: Localizations.maybeLocaleOf(context),
        )..layout(maxWidth: constraints.maxWidth);
        final cut = measure.didExceedMaxLines;
        measure.dispose();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(widget.text, style: style, maxLines: _open ? null : widget.lines, overflow: _open ? null : TextOverflow.ellipsis),
            if (cut)
              MergeSemantics(
                child: Semantics(
                  button: true,
                  expanded: _open,
                  child: IspaPressable(
                    onPressed: () => setState(() => _open = !_open),
                    builder: (context, state) => IspaFocusRing(
                      visible: state.focused,
                      radius: 4,
                      child: ConstrainedBox(
                        constraints: BoxConstraints(minHeight: theme.tapTarget, minWidth: theme.tapTarget),
                        child: Align(
                          alignment: AlignmentDirectional.centerStart,
                          widthFactor: 1,
                          heightFactor: 1,
                          child: Text(
                            _open
                                ? widget.lessLabel ?? texts('ispa.read-more.less', 'Show less')
                                : widget.moreLabel ?? texts('ispa.read-more.more', 'Read more'),
                            style: theme
                                .text(15, weight: FontWeight.w500, color: theme.colors.primaryInk)
                                .copyWith(decoration: state.active ? TextDecoration.underline : TextDecoration.none),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}
