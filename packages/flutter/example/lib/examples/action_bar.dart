import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ActionBarExample extends StatefulWidget {
  const ActionBarExample({super.key});

  @override
  State<ActionBarExample> createState() => _ActionBarExampleState();
}

class _ActionBarExampleState extends State<ActionBarExample> {
  int _selected = 2;

  @override
  Widget build(BuildContext context) => Column(
    spacing: 12,
    children: [
      IButton(onPressed: () => setState(() => _selected++), child: const Text('Select another order')),
      IActionBar(
        open: _selected > 0,
        variant: IActionBarVariant.bulk,
        count: _selected,
        actions: [
          IButton(variant: IButtonVariant.ghost, onPressed: () => setState(() => _selected = 0), child: const Text('Clear')),
          IButton(danger: true, onPressed: () => setState(() => _selected = 0), child: const Text('Delete')),
        ],
      ),
    ],
  );
}
