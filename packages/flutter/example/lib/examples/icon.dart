import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class IconExample extends StatelessWidget {
  const IconExample({super.key});

  @override
  Widget build(BuildContext context) => const Wrap(
    spacing: 16,
    runSpacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      // An icon is decoration unless it has a label.
      IIcon(IspaIcons.search),
      IIcon(IspaIcons.calendar),
      IIcon(IspaIcons.pencil),
      IIcon(IspaIcons.star, size: 32, color: Color(0xFFD97706), label: 'Favourite product'),
    ],
  );
}
