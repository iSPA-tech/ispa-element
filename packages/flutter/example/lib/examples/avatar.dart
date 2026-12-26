import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class AvatarExample extends StatelessWidget {
  const AvatarExample({super.key});

  @override
  Widget build(BuildContext context) => const Row(
    spacing: 12,
    children: [
      // Pass `image` for a photo; the child shows when there is none.
      IAvatar(alt: 'Lan Tran', child: Text('LT')),
      IAvatar(alt: 'Head office', size: IspaSize.lg, shape: IAvatarShape.square, child: Text('HQ')),
      IAvatar(alt: 'Guest'),
    ],
  );
}
