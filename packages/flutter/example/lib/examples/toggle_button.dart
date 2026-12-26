import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ToggleButtonExample extends StatefulWidget {
  const ToggleButtonExample({super.key});

  @override
  State<ToggleButtonExample> createState() => _ToggleButtonExampleState();
}

class _ToggleButtonExampleState extends State<ToggleButtonExample> {
  bool _liked = false;
  bool _saved = true;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    children: [
      IToggleButton(label: 'Like', pressed: _liked, count: _liked ? 128 : 127, onChanged: (value) => setState(() => _liked = value)),
      // IToggleButtonIcon.star is the third icon.
      IToggleButton(label: 'Save', icon: IToggleButtonIcon.bookmark, pressed: _saved, onChanged: (value) => setState(() => _saved = value)),
    ],
  );
}
