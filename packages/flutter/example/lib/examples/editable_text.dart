import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class EditableTextExample extends StatefulWidget {
  const EditableTextExample({super.key});

  @override
  State<EditableTextExample> createState() => _EditableTextExampleState();
}

class _EditableTextExampleState extends State<EditableTextExample> {
  String _name = 'Summer collection';

  @override
  Widget build(BuildContext context) => IEditableText(
    value: _name,
    onChanged: (value) => setState(() => _name = value),
    label: 'Collection name',
    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
  );
}
