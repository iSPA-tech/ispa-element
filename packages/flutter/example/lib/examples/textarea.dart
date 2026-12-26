import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TextareaExample extends StatefulWidget {
  const TextareaExample({super.key});

  @override
  State<TextareaExample> createState() => _TextareaExampleState();
}

class _TextareaExampleState extends State<TextareaExample> {
  String _note = '';

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Delivery note',
    extra: _note.isEmpty ? null : 'The courier will see this note.',
    child: ITextarea(
      placeholder: 'Anything the courier should know',
      showCount: true,
      maxLength: 200,
      onChanged: (value) => setState(() => _note = value),
    ),
  );
}
