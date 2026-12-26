import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class QrCodeExample extends StatelessWidget {
  const QrCodeExample({super.key});

  @override
  Widget build(BuildContext context) => const Center(
    child: IQrCode(value: 'https://example.com/orders/2041', label: 'Order 2041', size: 180),
  );
}
