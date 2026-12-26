import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class AlertExample extends StatefulWidget {
  const AlertExample({super.key});

  @override
  State<AlertExample> createState() => _AlertExampleState();
}

class _AlertExampleState extends State<AlertExample> {
  bool _restocked = false;

  @override
  Widget build(BuildContext context) => Column(
    spacing: 12,
    children: [
      if (_restocked)
        const IAlert(variant: IAlertVariant.success, dismissible: true, child: Text('The restock order was sent.'))
      else
        IAlert(
          variant: IAlertVariant.warning,
          title: const Text('Low stock'),
          action: IButton(size: IspaSize.sm, onPressed: () => setState(() => _restocked = true), child: const Text('Restock')),
          child: const Text('Three products are almost sold out.'),
        ),
      const IAlert(variant: IAlertVariant.info, child: Text('A new price list starts on Monday.')),
    ],
  );
}
