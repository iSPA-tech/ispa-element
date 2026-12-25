import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

final overlaysEntries = <GalleryEntry>[
  GalleryEntry(
    'Modal with a form',
    (context) => IButton(
      variant: IButtonVariant.primary,
      onPressed: () => IModal.show<void>(
        context,
        title: 'Rename the product',
        okText: 'Save',
        onOk: () => Future<void>.delayed(const Duration(milliseconds: 1200)),
        child: const IInput(label: 'Product name', initialValue: 'Linen shirt, sand'),
      ),
      child: const Text('Rename'),
    ),
  ),
  GalleryEntry(
    'Questions',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        IButton(
          onPressed: () => IModal.confirm(
            context,
            title: 'Publish the price list?',
            content: 'Customers see the new prices at once.',
            okText: 'Publish',
            onOk: () => Future<void>.delayed(const Duration(milliseconds: 1200)),
          ),
          child: const Text('Publish'),
        ),
        IButton(
          variant: IButtonVariant.danger,
          onPressed: () => IModal.confirm(
            context,
            title: 'Delete the shop "outlet"?',
            content: 'Its products and orders are removed for good.',
            okText: 'Delete shop',
            confirmText: 'outlet',
            danger: true,
          ),
          child: const Text('Delete shop'),
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Drawer from the bottom and from the side',
    (context) => Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        for (final (side, name, text) in const [
          (IspaSide.bottom, 'Delivery', 'Orders placed before 14:00 leave the same day. On Saturdays they leave on Monday.'),
          (IspaSide.right, 'Order details', 'Order 2041 was placed by Maria Lopez on Friday. Three items are packed, one is on its way.'),
          (IspaSide.top, 'Notices', 'The price list was published this morning.'),
        ])
          IButton(
            onPressed: () => IDrawer.show<void>(
              context,
              side: side,
              title: name,
              child: Text(text),
              footer: Builder(
                builder: (context) => IButton(
                  block: true,
                  variant: IButtonVariant.primary,
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Done'),
                ),
              ),
            ),
            child: Text(name),
          ),
      ],
    ),
  ),
  GalleryEntry(
    'Popover',
    (context) => IPopover(
      title: 'Delivery',
      placement: IspaPlacement.bottomStart,
      content: const Text('Orders placed before 14:00 leave the same day.'),
      child: IButton(onPressed: () {}, child: const Text('When is it sent?')),
    ),
  ),
  GalleryEntry(
    'Tooltip: hold the button',
    (context) => ITooltip(
      text: 'Copy the link to this order',
      child: IButton(shape: IButtonShape.square, semanticLabel: 'Copy link', onPressed: () {}, icon: const IIcon(IspaIcons.copy)),
    ),
  ),
  GalleryEntry(
    'Popconfirm',
    (context) => IPopconfirm(
      title: 'Remove this item?',
      description: 'It leaves the basket. You can add it again.',
      okText: 'Remove',
      danger: true,
      onConfirm: () => Future<void>.delayed(const Duration(milliseconds: 1200)),
      builder: (context, open) => IButton(variant: IButtonVariant.danger, onPressed: open, child: const Text('Remove item')),
    ),
  ),
  GalleryEntry(
    'Lightbox',
    (context) => IButton(
      icon: const IIcon(IspaIcons.image),
      onPressed: () => ILightbox.show(
        context,
        images: const [
          ILightboxImage(image: _Drawn(Color(0xFF0E7490), Color(0xFFFDE68A)), alt: 'Hills at sunrise', caption: 'The linen field in June'),
          ILightboxImage(image: _Drawn(Color(0xFF7C3AED), Color(0xFFFBCFE8)), alt: 'Hills at dusk', caption: 'The dye works'),
          ILightboxImage(image: _Drawn(Color(0xFF166534), Color(0xFFBFDBFE)), alt: 'Green hills'),
        ],
      ),
      child: const Text('See the photos'),
    ),
  ),
  GalleryEntry('Toasts', (context) => const _Messages()),
];

class _Messages extends StatelessWidget {
  const _Messages();

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 4,
    children: [
      IButton(onPressed: () => IToast.of(context).success('Order saved'), child: const Text('Saved')),
      IButton(onPressed: () => IToast.of(context).error('The payment could not be taken', duration: 8), child: const Text('Error')),
      IButton(
        onPressed: () => IToast.of(context).info(
          'Product archived',
          action: ToastAction(label: 'Undo', onPressed: () {}),
        ),
        child: const Text('With undo'),
      ),
      IButton(
        onPressed: () => IToast.of(context).promise(
          Future<int>.delayed(const Duration(seconds: 2), () => 24),
          loading: 'Importing products',
          success: (count) => '$count products imported',
          error: (_) => 'The import failed',
        ),
        child: const Text('Import'),
      ),
    ],
  );
}

/// A picture drawn here, so that the example needs no network.
class _Drawn extends ImageProvider<_Drawn> {
  const _Drawn(this.land, this.sky);

  final Color land;
  final Color sky;

  @override
  Future<_Drawn> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(_Drawn key, ImageDecoderCallback decode) {
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    canvas.drawColor(sky, BlendMode.src);
    canvas.drawCircle(const Offset(560, 210), 80, Paint()..color = const Color(0xFFFFF7ED));
    for (final (top, shade) in [(330.0, 0.55), (420.0, 0.8), (500.0, 1.0)]) {
      final hill = Path()
        ..moveTo(0, top + 60)
        ..quadraticBezierTo(220, top - 80, 450, top + 40)
        ..quadraticBezierTo(630, top + 120, 800, top - 20)
        ..lineTo(800, 600)
        ..lineTo(0, 600)
        ..close();
      canvas.drawPath(hill, Paint()..color = Color.lerp(sky, land, shade)!);
    }
    final picture = recorder.endRecording();
    final image = picture.toImageSync(800, 600);
    picture.dispose();
    return OneFrameImageStreamCompleter(SynchronousFuture(ImageInfo(image: image)));
  }
}
