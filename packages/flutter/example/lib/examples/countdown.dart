import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

// Fixed once: a new end on every build would restart the countdown.
final _saleEnds = DateTime.now().add(const Duration(days: 2, hours: 5));

class CountdownExample extends StatelessWidget {
  const CountdownExample({super.key});

  @override
  Widget build(BuildContext context) => ICountdown(to: _saleEnds, label: 'Sale ends');
}
