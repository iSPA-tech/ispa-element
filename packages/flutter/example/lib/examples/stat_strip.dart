import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class StatStripExample extends StatelessWidget {
  const StatStripExample({super.key});

  @override
  Widget build(BuildContext context) => const IStatStrip(
    cols: 3,
    children: [
      IStatTile(label: 'Visitors', value: 8421, delta: 3.2),
      IStatTile(label: 'Returns', value: 3, tone: IStatTone.danger, valueTone: IStatTone.danger),
      IStatTile(label: 'New customers', value: 96, delta: 0),
    ],
  );
}
