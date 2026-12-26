import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class SpinExample extends StatefulWidget {
  const SpinExample({super.key});

  @override
  State<SpinExample> createState() => _SpinExampleState();
}

class _SpinExampleState extends State<SpinExample> {
  bool _updating = true;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 12,
    children: [
      // Without a child it is a spinner alone.
      ISpin(
        spinning: _updating,
        child: const ICard(title: Text('Price list'), child: Text('Coffee beans, 500 g\nGreen tea, 100 g\nHoney, 350 ml')),
      ),
      IButton(onPressed: () => setState(() => _updating = !_updating), child: Text(_updating ? 'Stop' : 'Update prices')),
    ],
  );
}
