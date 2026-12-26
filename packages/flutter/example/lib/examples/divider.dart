import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class DividerExample extends StatelessWidget {
  const DividerExample({super.key});

  @override
  Widget build(BuildContext context) => const Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text('Items in your order'),
      IDivider(),
      Text('Delivery and payment'),
      IDivider(orientation: IDividerOrientation.left, child: Text('Older orders')),
      Text('Three orders from November'),
    ],
  );
}
