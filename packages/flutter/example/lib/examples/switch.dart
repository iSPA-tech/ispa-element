import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class SwitchExample extends StatefulWidget {
  const SwitchExample({super.key});

  @override
  State<SwitchExample> createState() => _SwitchExampleState();
}

class _SwitchExampleState extends State<SwitchExample> {
  bool _alerts = true;
  bool _open = false;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 8,
    children: [
      ISwitch(
        value: _alerts,
        onChanged: (value) => setState(() => _alerts = value),
        title: 'Stock alerts',
        desc: 'A message when a product runs low',
        float: ISwitchFloat.right,
      ),
      ISwitch(value: _open, onChanged: (value) => setState(() => _open = value), label: 'Online orders', textOn: 'Open', textOff: 'Closed'),
    ],
  );
}
