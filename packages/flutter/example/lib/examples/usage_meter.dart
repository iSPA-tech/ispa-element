import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class UsageMeterExample extends StatelessWidget {
  const UsageMeterExample({super.key});

  @override
  Widget build(BuildContext context) => const IUsageMeter(
    label: 'Storage',
    unit: 'GB',
    max: 50,
    segments: [
      IUsageMeterSegment('Product photos', 18, color: IUsageMeterColor.primary),
      IUsageMeterSegment('Invoices', 7, color: IUsageMeterColor.info),
      IUsageMeterSegment('Backups', 4, color: IUsageMeterColor.neutral),
    ],
  );
}
