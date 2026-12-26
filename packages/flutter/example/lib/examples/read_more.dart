import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ReadMoreExample extends StatelessWidget {
  const ReadMoreExample({super.key});

  @override
  Widget build(BuildContext context) => const IReadMore(
    'A hand-thrown stoneware mug with a matte glaze. It holds 350 ml, keeps coffee warm and goes in the dishwasher. '
    'Each one is shaped by hand, so the colour and the rim differ a little from mug to mug. We pack it in recycled paper.',
    lines: 2,
  );
}
