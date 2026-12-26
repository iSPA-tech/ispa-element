import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ModalExample extends StatelessWidget {
  const ModalExample({super.key});

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    children: [
      IButton(
        variant: IButtonVariant.primary,
        onPressed: () => IModal.show<void>(
          context,
          title: 'Rename the product',
          okText: 'Save',
          onOk: () => Future<void>.delayed(const Duration(seconds: 1)),
          child: const IInput(label: 'Product name', initialValue: 'Linen shirt, sand'),
        ),
        child: const Text('Rename'),
      ),
      IButton(
        variant: IButtonVariant.danger,
        onPressed: () => IModal.confirm(
          context,
          title: 'Delete this product?',
          content: 'It is removed from the shop for good.',
          okText: 'Delete',
          danger: true,
        ),
        child: const Text('Delete'),
      ),
    ],
  );
}
