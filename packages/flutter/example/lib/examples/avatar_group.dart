import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class AvatarGroupExample extends StatelessWidget {
  const AvatarGroupExample({super.key});

  @override
  Widget build(BuildContext context) => const IAvatarGroup(
    max: 4,
    items: [
      IAvatarGroupItem(name: 'Lan Tran'),
      IAvatarGroupItem(name: 'Minh Vo'),
      IAvatarGroupItem(name: 'An Le'),
      IAvatarGroupItem(name: 'Binh Pham'),
      IAvatarGroupItem(name: 'Chi Do'),
      IAvatarGroupItem(name: 'Dung Ho'),
    ],
  );
}
