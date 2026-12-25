import 'package:flutter/widgets.dart';

import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_avatar.dart';

/// One person of an [IAvatarGroup].
class IAvatarGroupItem {
  const IAvatarGroupItem({required this.name, this.image});

  final String name;

  /// Without a picture, or when it fails, the initials of [name] are drawn.
  final ImageProvider? image;
}

/// A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
///
/// Contract: packages/contracts/components/avatar-group.md
class IAvatarGroup extends StatelessWidget {
  const IAvatarGroup({super.key, this.items = const [], this.max = 4, this.size = IspaSize.base, this.dimension, this.label});

  final List<IAvatarGroupItem> items;

  /// How many avatars are shown; the rest are counted in one chip.
  final int max;

  /// An avatar size.
  final IspaSize size;
  final double? dimension;

  /// Names the group.
  final String? label;

  // The first letter of the first two words, by character: an emoji is more than one code unit.
  static String _initials(String name) =>
      name.trim().split(RegExp(r'\s+')).where((word) => word.isNotEmpty).take(2).map((word) => word.characters.first.toUpperCase()).join();

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final texts = IspaTheme.textsOf(context);
    final extent = IAvatar.extentOf(size, dimension);
    final overlap = dimension != null ? extent * 0.17 : (extent <= 24 ? 2.0 : 4.0);
    // A little smaller than in an avatar alone, so the next avatar does not cover the second letter.
    final style = TextStyle(fontSize: 0.85 * (dimension != null ? extent / 2 : (extent <= 24 ? 12 : (extent <= 32 ? 14 : 16))));
    final limit = max < 0 ? 0 : max;
    final rest = items.skip(limit).toList();
    final avatars = [
      for (final person in items.take(limit))
        IAvatar(
          image: person.image,
          alt: person.name,
          size: size,
          dimension: dimension,
          child: Text(_initials(person.name), style: style),
        ),
      if (rest.isNotEmpty)
        IAvatar(
          alt: texts('ispa.avatar-group.more', '{count} more: {names}', {
            'count': rest.length,
            'names': rest.map((p) => p.name).join(', '),
          }),
          size: size,
          dimension: dimension,
          child: Text('+${rest.length}', style: style),
        ),
    ];
    final step = extent - overlap;
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: label ?? texts('ispa.avatar-group.label', 'Members'),
      child: avatars.isEmpty
          ? const SizedBox.shrink()
          : FittedBox(
              fit: BoxFit.scaleDown,
              child: SizedBox(
                width: step * (avatars.length - 1) + extent + 4,
                height: extent + 4,
                child: Stack(
                  children: [
                    for (var i = 0; i < avatars.length; i++)
                      PositionedDirectional(
                        start: step * i,
                        top: 0,
                        child: Container(
                          padding: const EdgeInsets.all(2),
                          decoration: BoxDecoration(color: theme.colors.surface, shape: BoxShape.circle),
                          child: avatars[i],
                        ),
                      ),
                  ],
                ),
              ),
            ),
    );
  }
}
