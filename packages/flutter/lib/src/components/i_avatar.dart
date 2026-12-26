import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

enum IAvatarShape { circle, square }

/// Round or square picture of a person or an account, with a text or icon in its place when there is no picture.
///
/// Contract: packages/contracts/components/avatar.md
class IAvatar extends StatefulWidget {
  const IAvatar({
    super.key,
    this.image,
    this.alt,
    this.size = IspaSize.base,
    this.dimension,
    this.shape = IAvatarShape.circle,
    this.onError,
    this.child,
  });

  /// A photo is decoded for the size of the avatar and not for its own. Pass a [ResizeImage] to choose the size, for example to precache or
  /// evict the same picture.
  final ImageProvider? image;

  /// Who or what it shows. A screen reader says it in place of the initials.
  final String? alt;

  /// `xs` and `sm` are 24 wide, `base` and `md` 32, `lg` 40.
  final IspaSize size;

  /// A width and height of your own, in place of [size].
  final double? dimension;
  final IAvatarShape shape;

  /// The picture failed to load.
  final VoidCallback? onError;

  /// Initials or an icon, shown without a picture or when it fails. Without one, a person.
  final Widget? child;

  /// The width and height that [size] and [dimension] give.
  static double extentOf(IspaSize size, [double? dimension]) =>
      dimension ??
      switch (size) {
        IspaSize.xs || IspaSize.sm => 24,
        IspaSize.base || IspaSize.md => 32,
        IspaSize.lg => 40,
      };

  @override
  State<IAvatar> createState() => _IAvatarState();
}

class _IAvatarState extends State<IAvatar> {
  static const _person = IspaIconData('M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z');

  ImageProvider? _reported;

  void _failed() {
    if (_reported == widget.image) return;
    _reported = widget.image;
    // The picture reports its failure while it is built.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) widget.onError?.call();
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final extent = IAvatar.extentOf(widget.size, widget.dimension);
    final fontSize = widget.dimension != null ? (extent / 2).roundToDouble() : (extent <= 24 ? 12.0 : (extent <= 32 ? 14.0 : 16.0));
    final fallback = Padding(
      padding: const EdgeInsets.all(2),
      // Large text must not push the initials out of the circle.
      child: Center(
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: IconTheme(
            data: IconThemeData(size: extent * 0.6, color: colors.inkMuted),
            child: DefaultTextStyle(
              style: theme.text(fontSize, color: colors.inkMuted, height: 1),
              maxLines: 1,
              child: widget.child ?? const IIcon(_person),
            ),
          ),
        ),
      ),
    );
    // Twice the avatar in the longer side, so that a photo of up to 2 by 1 still covers it. A longer one gets a little soft.
    final pixels = (extent * 2 * (MediaQuery.maybeDevicePixelRatioOf(context) ?? 1)).ceil();
    final image = switch (widget.image) {
      null => null,
      final ResizeImage own => own,
      final photo => ResizeImage(photo, width: pixels, height: pixels, policy: ResizeImagePolicy.fit),
    };
    final box = Container(
      width: extent,
      height: extent,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: colors.avatar,
        borderRadius: BorderRadius.circular(widget.shape == IAvatarShape.circle ? extent / 2 : theme.radius),
      ),
      child: image == null
          ? fallback
          : Image(
              image: image,
              width: extent,
              height: extent,
              fit: BoxFit.cover,
              excludeFromSemantics: true,
              errorBuilder: (context, error, stack) {
                _failed();
                return fallback;
              },
            ),
    );
    final alt = widget.alt;
    if (alt == null || alt.isEmpty) return box;
    return Semantics(container: true, image: true, label: alt, excludeSemantics: true, child: box);
  }
}
