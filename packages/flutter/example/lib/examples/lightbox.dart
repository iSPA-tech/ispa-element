import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

// Use AssetImage or your own addresses here.
const _photos = [
  ILightboxImage(image: NetworkImage('https://picsum.photos/id/30/800/600'), alt: 'A white mug', caption: 'Stoneware mug, 350 ml'),
  ILightboxImage(image: NetworkImage('https://picsum.photos/id/42/800/600'), alt: 'A coffee shop', caption: 'Our shop in Hanoi'),
];

class LightboxExample extends StatelessWidget {
  const LightboxExample({super.key, this.photos = _photos});

  final List<ILightboxImage> photos;

  @override
  Widget build(BuildContext context) => IButton(
    icon: const IIcon(IspaIcons.image),
    onPressed: () => ILightbox.show(context, images: photos),
    child: const Text('See the photos'),
  );
}
