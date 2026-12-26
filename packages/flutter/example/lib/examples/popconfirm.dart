import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class PopconfirmExample extends StatefulWidget {
  const PopconfirmExample({super.key});

  @override
  State<PopconfirmExample> createState() => _PopconfirmExampleState();
}

class _PopconfirmExampleState extends State<PopconfirmExample> {
  bool _removed = false;

  @override
  Widget build(BuildContext context) => IPopconfirm(
    title: 'Remove this item?',
    description: 'It leaves the basket. You can add it again.',
    okText: 'Remove',
    danger: true,
    onConfirm: () => setState(() => _removed = true),
    builder: (context, open) =>
        IButton(variant: IButtonVariant.danger, onPressed: _removed ? null : open, child: Text(_removed ? 'Removed' : 'Remove item')),
  );
}
