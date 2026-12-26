import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ProgressExample extends StatefulWidget {
  const ProgressExample({super.key});

  @override
  State<ProgressExample> createState() => _ProgressExampleState();
}

class _ProgressExampleState extends State<ProgressExample> {
  int _packed = 5;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 12,
    children: [
      IProgress(percent: _packed * 12.5, label: 'Items packed'),
      IButton(onPressed: _packed < 8 ? () => setState(() => _packed++) : null, child: const Text('Pack next item')),
      const IProgress(percent: 75, type: IProgressType.circle),
    ],
  );
}
