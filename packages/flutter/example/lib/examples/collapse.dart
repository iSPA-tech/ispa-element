import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class CollapseExample extends StatelessWidget {
  const CollapseExample({super.key});

  @override
  Widget build(BuildContext context) => const ICollapse<String>(
    accordion: true,
    initialValue: ['shipping'],
    panels: [
      ICollapsePanel(value: 'shipping', header: 'Shipping', child: Text('Orders placed before 2 pm leave the same day.')),
      ICollapsePanel(value: 'returns', header: 'Returns', extra: Text('30 days'), child: Text('Bring the receipt to any shop.')),
      ICollapsePanel(value: 'payment', header: 'Payment', child: Text('Card, bank transfer or cash on delivery.')),
    ],
  );
}
