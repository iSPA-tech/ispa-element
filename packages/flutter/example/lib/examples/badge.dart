import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class BadgeExample extends StatefulWidget {
  const BadgeExample({super.key});

  @override
  State<BadgeExample> createState() => _BadgeExampleState();
}

class _BadgeExampleState extends State<BadgeExample> {
  bool _inStockOnly = true;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      const IBadge(variant: IBadgeVariant.success, dot: true, child: Text('Paid')),
      const IBadge(variant: IBadgeVariant.warning, child: Text('Awaiting pickup')),
      if (_inStockOnly)
        IBadge(
          variant: IBadgeVariant.primary,
          dismissible: true,
          onDismiss: () => setState(() => _inStockOnly = false),
          child: const Text('In stock'),
        ),
    ],
  );
}
