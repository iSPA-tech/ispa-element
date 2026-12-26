import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class DescriptionsExample extends StatelessWidget {
  const DescriptionsExample({super.key});

  @override
  Widget build(BuildContext context) => const IDescriptions(
    bordered: true,
    items: [
      IDescriptionsItem(label: 'Order', value: Text('#20418')),
      IDescriptionsItem(label: 'Customer', value: Text('Linh Tran')),
      IDescriptionsItem(label: 'Address', value: Text('12 Le Loi Street, Hue'), span: 2),
    ],
  );
}
