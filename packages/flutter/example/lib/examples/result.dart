import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ResultExample extends StatelessWidget {
  const ResultExample({super.key});

  @override
  Widget build(BuildContext context) => IResult(
    status: IResultStatus.success,
    title: const Text('Payment received'),
    subTitle: const Text('Order 2041 will be packed today.'),
    extra: IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('View order')),
  );
}
