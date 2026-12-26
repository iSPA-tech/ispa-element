import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class PopoverExample extends StatelessWidget {
  const PopoverExample({super.key});

  @override
  Widget build(BuildContext context) => IPopover(
    title: 'Delivery',
    placement: IspaPlacement.bottomStart,
    content: const Text('Orders placed before 2 pm leave the same day.'),
    child: IButton(onPressed: () {}, child: const Text('When is it sent?')),
  );
}
