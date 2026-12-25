import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../theme/theme.dart';

/// Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
///
/// Contract: packages/contracts/components/empty.md
class IEmpty extends StatelessWidget {
  const IEmpty({super.key, this.icon, this.title, this.description, this.simple = false, this.action});

  /// A picture for the circle. Without one, an inbox.
  final Widget? icon;

  /// What is missing.
  final String? title;

  /// Why it is empty, or what to do next.
  final String? description;

  /// The small look of a table or a list.
  final bool simple;

  /// One action.
  final Widget? action;

  static const _inbox = IspaIconData(
    'M4.5 3.5h11A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM3 11.5h4a3 3 0 0 0 6 0h4',
    stroke: 1.5,
  );

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final circle = simple ? 40.0 : 48.0;
    final given = title == null || title!.isEmpty ? null : title;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            height: simple ? 40 : 100,
            child: Center(
              child: Container(
                width: circle,
                height: circle,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: colors.surfaceSunken,
                  shape: BoxShape.circle,
                  border: Border.all(color: colors.border),
                ),
                child: IconTheme(
                  data: IconThemeData(size: simple ? 20 : 24, color: colors.inkFaint),
                  child: icon ?? const IIcon(_inbox),
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            given ?? IspaTheme.textsOf(context)('ispa.empty.title', 'Nothing here yet'),
            textAlign: TextAlign.center,
            style: theme.text(15, weight: FontWeight.w500, height: 1.5),
          ),
          if (description case final description? when description.isNotEmpty)
            Text(
              description,
              textAlign: TextAlign.center,
              style: theme.text(15, color: colors.inkMuted, height: 1.5),
            ),
          if (action != null) Padding(padding: const EdgeInsets.only(top: 16), child: action),
        ],
      ),
    );
  }
}
