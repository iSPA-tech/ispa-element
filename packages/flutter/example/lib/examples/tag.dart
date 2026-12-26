import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TagExample extends StatefulWidget {
  const TagExample({super.key});

  @override
  State<TagExample> createState() => _TagExampleState();
}

class _TagExampleState extends State<TagExample> {
  bool _hanoi = true;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      const ITag(tone: ITagTone.success, child: Text('Delivered')),
      const ITag(tone: ITagTone.warning, child: Text('Late')),
      const ITag(tone: ITagTone.purple, icon: IIcon(IspaIcons.star), child: Text('VIP')),
      if (_hanoi) ITag(closable: true, onClose: () => setState(() => _hanoi = false), child: const Text('Hanoi')),
    ],
  );
}
