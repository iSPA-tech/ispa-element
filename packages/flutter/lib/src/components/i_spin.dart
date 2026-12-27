import 'package:flutter/widgets.dart';

import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// Loading ring, alone or over a block of content that is being loaded.
///
/// Contract: packages/contracts/components/spin.md
class ISpin extends StatelessWidget {
  const ISpin({super.key, this.spinning = true, this.tip, this.size = IspaSize.base, this.indicator, this.child});

  final bool spinning;

  /// A text under the ring.
  final String? tip;

  /// `xs` and `sm` are the small ring, `lg` the large one.
  final IspaSize size;

  /// Takes the place of the ring.
  final Widget? indicator;

  /// The content the ring stands over. It is dimmed and takes no presses while it spins.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final diameter = switch (size) {
      IspaSize.xs || IspaSize.sm => 16.0,
      IspaSize.base || IspaSize.md => 20.0,
      IspaSize.lg => 32.0,
    };
    final shown = tip == null || tip!.isEmpty ? null : tip;
    final ring = Semantics(
      container: true,
      liveRegion: true,
      label: IspaTheme.textsOf(context)('ispa.spin.loading', 'Loading'),
      value: shown,
      child: ExcludeSemantics(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [
            indicator ?? IspaRing(size: diameter, color: colors.primaryInk),
            if (shown != null)
              Text(
                shown,
                textAlign: TextAlign.center,
                style: theme.text(15, color: colors.inkMuted, height: 1.4),
              ),
          ],
        ),
      ),
    );
    if (child == null) return spinning ? ring : const SizedBox.shrink();
    // The ring alone can be told from the content by its movement and colour. A text over a text cannot, so it brings its own ground.
    final over = shown == null
        ? ring
        : DecoratedBox(
            decoration: BoxDecoration(
              color: colors.surface,
              borderRadius: BorderRadius.circular(theme.radius),
              border: Border.all(color: colors.border),
            ),
            child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), child: ring),
          );
    return Stack(
      alignment: Alignment.center,
      fit: StackFit.passthrough,
      children: [
        // The same widgets with and without the ring, so that the content keeps its state.
        ExcludeSemantics(
          excluding: spinning,
          child: ExcludeFocus(
            excluding: spinning,
            child: IgnorePointer(
              ignoring: spinning,
              child: AnimatedOpacity(
                opacity: spinning ? 0.5 : 1,
                duration: IspaTheme.durationOf(context, (m) => m.base),
                curve: theme.motion.standardCurve,
                child: child,
              ),
            ),
          ),
        ),
        if (spinning) Center(widthFactor: 1, heightFactor: 1, child: over),
      ],
    );
  }
}
