import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class StatisticExample extends StatelessWidget {
  const StatisticExample({super.key});

  @override
  Widget build(BuildContext context) => const Wrap(
    spacing: 32,
    runSpacing: 16,
    children: [
      IStatistic(title: Text('Orders today'), value: 1284),
      IStatistic(title: Text('Average basket'), value: 342000, suffix: Text('₫')),
    ],
  );
}
