import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _categories = [
  ITreeNode(
    key: 'kitchen',
    title: 'Kitchen',
    children: [
      ITreeNode(key: 'cups', title: 'Cups and mugs'),
      ITreeNode(key: 'textiles', title: 'Aprons and towels'),
    ],
  ),
  ITreeNode(
    key: 'home',
    title: 'Home',
    children: [ITreeNode(key: 'blankets', title: 'Blankets and throws')],
  ),
  ITreeNode(key: 'gifts', title: 'Gift cards'),
];

class TreeExample extends StatefulWidget {
  const TreeExample({super.key});

  @override
  State<TreeExample> createState() => _TreeExampleState();
}

class _TreeExampleState extends State<TreeExample> {
  List<String> _checked = const ['cups'];

  @override
  Widget build(BuildContext context) => ITree<String>(
    nodes: _categories,
    checkable: true,
    initialExpandedKeys: const ['kitchen'],
    checkedKeys: _checked,
    onCheck: (keys, info) => setState(() => _checked = keys),
  );
}
