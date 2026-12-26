import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class CopyButtonExample extends StatelessWidget {
  const CopyButtonExample({super.key});

  @override
  Widget build(BuildContext context) => const Wrap(
    spacing: 12,
    runSpacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      Text('Discount code SPRING10'),
      ICopyButton(value: 'SPRING10', label: 'Copy code'),
    ],
  );
}
