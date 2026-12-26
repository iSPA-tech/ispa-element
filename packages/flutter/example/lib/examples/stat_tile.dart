import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class StatTileExample extends StatelessWidget {
  const StatTileExample({super.key});

  @override
  Widget build(BuildContext context) => IStatTile(
    label: 'Revenue this month',
    value: 128400000,
    format: IStatFormat.currency,
    previous: 112000000,
    spark: const [4, 6, 5, 9, 8, 12],
    onPressed: () {},
  );
}
