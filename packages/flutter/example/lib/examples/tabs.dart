import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

final _tabs = [
  ITabItem(value: 'details', label: 'Details', builder: (_) => const Text('Arabica beans, roasted in small batches every week.')),
  ITabItem(value: 'stock', label: 'Stock', builder: (_) => const Text('42 bags in the shop, 120 in the warehouse.')),
  ITabItem(value: 'reviews', label: 'Reviews', builder: (_) => const Text('4.7 out of 5 from 86 reviews.')),
];

class TabsExample extends StatelessWidget {
  const TabsExample({super.key});

  // Pass value and onChanged when the app has to know which tab is open.
  @override
  Widget build(BuildContext context) => ITabs<String>(label: 'Product', items: _tabs);
}
