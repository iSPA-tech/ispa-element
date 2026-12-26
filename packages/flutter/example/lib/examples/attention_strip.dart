import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class AttentionStripExample extends StatelessWidget {
  const AttentionStripExample({super.key});

  @override
  Widget build(BuildContext context) => IAttentionStrip(
    items: [
      IAttentionItem(
        key: 'orders_waiting',
        count: 4,
        label: 'Orders waiting to be packed',
        description: 'They are late after 5 pm.',
        onPressed: () {},
      ),
      IAttentionItem(
        key: 'payment_setup',
        count: true,
        label: 'Card payments are not set up',
        tone: IAttentionTone.danger,
        primary: true,
        action: 'Set up',
        onPressed: () {},
      ),
    ],
  );
}
