import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class CountExample extends StatefulWidget {
  const CountExample({super.key});

  @override
  State<CountExample> createState() => _CountExampleState();
}

class _CountExampleState extends State<CountExample> {
  int _orders = 1284;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 16,
    runSpacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      // ICountMode.odometer rolls the digits instead.
      ICount(
        value: _orders,
        style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w600),
      ),
      IButton(size: IspaSize.sm, onPressed: () => setState(() => _orders += 125), child: const Text('New orders')),
    ],
  );
}
