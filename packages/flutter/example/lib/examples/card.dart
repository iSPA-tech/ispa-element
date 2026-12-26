import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class CardExample extends StatelessWidget {
  const CardExample({super.key});

  @override
  Widget build(BuildContext context) => ICard(
    title: const Text('Delivery address'),
    extra: IButton(size: IspaSize.sm, variant: IButtonVariant.link, onPressed: () {}, child: const Text('Edit')),
    child: const Text('12 Hang Bac, Hoan Kiem, Hanoi. Leave the parcel with the guard.'),
  );
}
