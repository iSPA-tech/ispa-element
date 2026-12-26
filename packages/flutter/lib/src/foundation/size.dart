import 'package:flutter/widgets.dart';

/// The five sizes of a control. The names are those of the web, the heights are for a finger. A height is a minimum: large text makes a
/// control taller. `xs` and `sm` are for dense places: they are drawn smaller than a finger needs. A button or a field of its own gets the
/// target of the theme around it, a small button inside such a field does not.
enum IspaSize {
  xs(height: 28, fontSize: 12, padding: 8, gap: 4, icon: 14),
  sm(height: 36, fontSize: 14, padding: 12, gap: 6, icon: 16),
  base(height: 48, fontSize: 16, padding: 16, gap: 8, icon: 18),
  md(height: 52, fontSize: 16, padding: 18, gap: 8, icon: 20),
  lg(height: 56, fontSize: 18, padding: 20, gap: 10, icon: 22);

  const IspaSize({required this.height, required this.fontSize, required this.padding, required this.gap, required this.icon});

  final double height;
  final double fontSize;

  /// At the start and the end.
  final double padding;

  /// Between an icon and the text.
  final double gap;
  final double icon;
}

/// How a field is doing. It colours the edge and the message.
enum IspaStatus { error, warning, success }

/// `small` and `standard` of a box with content, such as a card.
enum IspaDensity { small, standard }

/// The widest a sheet, a dialog or a list gets on a tablet.
const double ispaMaxSheetWidth = 560;

/// The space of the keyboard and of the notch, for what lies over the page.
EdgeInsets ispaSafeInsets(BuildContext context) {
  final media = MediaQuery.of(context);
  return EdgeInsets.fromLTRB(
    media.viewPadding.left,
    media.viewPadding.top,
    media.viewPadding.right,
    media.viewInsets.bottom > 0 ? media.viewInsets.bottom : media.viewPadding.bottom,
  );
}
