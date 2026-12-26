import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class EmptyExample extends StatelessWidget {
  const EmptyExample({super.key});

  @override
  Widget build(BuildContext context) => IEmpty(
    title: 'No orders yet',
    description: 'Orders show here as soon as a customer buys something.',
    action: IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Share your shop')),
  );
}
