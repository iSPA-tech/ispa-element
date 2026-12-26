import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _steps = [
  IStep(title: 'Cart', description: '3 items'),
  IStep(title: 'Payment', description: 'Card or cash on delivery'),
  IStep(title: 'Delivery', subTitle: '2 days'),
];

class StepsExample extends StatefulWidget {
  const StepsExample({super.key});

  @override
  State<StepsExample> createState() => _StepsExampleState();
}

class _StepsExampleState extends State<StepsExample> {
  int _current = 1;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 16,
    children: [
      ISteps(current: _current, items: _steps),
      IButton(onPressed: () => setState(() => _current = (_current + 1) % _steps.length), child: const Text('Next step')),
    ],
  );
}
