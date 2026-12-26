import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ToastExample extends StatelessWidget {
  const ToastExample({super.key});

  @override
  Widget build(BuildContext context) => IToaster(
    // An app needs only one IToaster, around its navigator: WidgetsApp(builder: (context, child) => IToaster(child: child!)).
    child: Center(
      child: Builder(
        builder: (context) => Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            IButton(
              variant: IButtonVariant.primary,
              onPressed: () => IToast.of(context).success('Order saved'),
              child: const Text('Save order'),
            ),
            IButton(
              onPressed: () => IToast.of(context).info(
                'Product archived',
                action: ToastAction(label: 'Undo', onPressed: () {}),
              ),
              child: const Text('Archive product'),
            ),
          ],
        ),
      ),
    ),
  );
}
