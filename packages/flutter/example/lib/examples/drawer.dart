import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class DrawerExample extends StatelessWidget {
  const DrawerExample({super.key});

  @override
  Widget build(BuildContext context) => IButton(
    onPressed: () => IDrawer.show<void>(
      context,
      // IspaSide.right slides it in from the side.
      side: IspaSide.bottom,
      title: 'Order 2041',
      child: const Text('Three items are packed. The courier collects them before 5 pm.'),
      footer: Builder(
        builder: (context) =>
            IButton(block: true, variant: IButtonVariant.primary, onPressed: () => Navigator.of(context).pop(), child: const Text('Done')),
      ),
    ),
    child: const Text('Order details'),
  );
}
