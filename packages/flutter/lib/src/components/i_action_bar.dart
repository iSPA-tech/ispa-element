import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Which message the bar shows when it is given none.
enum IActionBarVariant { unsaved, bulk }

/// A bar that offers the next step for unsaved changes or for the rows that are selected.
///
/// It does not place itself: put it at the bottom of the screen, over the content, and give the content room below while it is open.
///
/// Contract: packages/contracts/components/action-bar.md
class IActionBar extends StatelessWidget {
  const IActionBar({super.key, this.open = false, this.variant = IActionBarVariant.unsaved, this.count = 0, this.message, this.actions});

  final bool open;
  final IActionBarVariant variant;

  /// How many rows are selected, for [IActionBarVariant.bulk].
  final int count;

  /// Takes the place of the message of the [variant].
  final Widget? message;

  /// The buttons. They wrap under the message on a narrow screen.
  final List<Widget>? actions;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final text = variant == IActionBarVariant.bulk
        ? texts('ispa.action-bar.selected', '{n} selected', {'n': count})
        : texts('ispa.action-bar.unsaved', 'You have unsaved changes');
    final bar = !open
        ? const SizedBox(key: ValueKey(false), width: double.infinity)
        : SafeArea(
            key: const ValueKey(true),
            top: false,
            child: Center(
              heightFactor: 1,
              child: Container(
                width: double.infinity,
                constraints: const BoxConstraints(maxWidth: 672),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: colors.surface,
                  borderRadius: BorderRadius.circular(theme.cardRadius),
                  border: Border.all(color: colors.borderStrong),
                  boxShadow: theme.shadow,
                ),
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    Semantics(
                      container: true,
                      liveRegion: true,
                      child: DefaultTextStyle(
                        style: theme.text(15, weight: FontWeight.w500, height: 1.4),
                        child: message ?? Text(text),
                      ),
                    ),
                    if (actions != null) Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: actions!),
                  ],
                ),
              ),
            ),
          );
    return AnimatedSwitcher(
      duration: IspaTheme.durationOf(context, (m) => m.base),
      switchInCurve: theme.motion.smoothCurve,
      switchOutCurve: theme.motion.smoothCurve,
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.3), end: Offset.zero).animate(animation),
          child: child,
        ),
      ),
      // A bar that is leaving takes no presses and is not read.
      layoutBuilder: (current, previous) => Stack(
        alignment: Alignment.bottomCenter,
        children: [
          for (final child in previous)
            ExcludeSemantics(
              child: ExcludeFocus(child: IgnorePointer(child: child)),
            ),
          ?current,
        ],
      ),
      child: bar,
    );
  }
}
