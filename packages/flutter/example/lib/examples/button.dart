import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ButtonExample extends StatefulWidget {
  const ButtonExample({super.key});

  @override
  State<ButtonExample> createState() => _ButtonExampleState();
}

class _ButtonExampleState extends State<ButtonExample> {
  bool _saving = false;

  Future<void> _save() async {
    setState(() => _saving = true);
    await Future<void>.delayed(const Duration(seconds: 1));
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    children: [
      IButton(
        variant: IButtonVariant.primary,
        icon: const IIcon(IspaIcons.check),
        loading: _saving,
        onPressed: _save,
        child: const Text('Save order'),
      ),
      IButton(variant: IButtonVariant.danger, onPressed: () {}, child: const Text('Cancel order')),
    ],
  );
}
