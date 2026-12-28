import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

Widget _wrap(List<Widget> children) => Wrap(spacing: 8, runSpacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: children);

Widget _stack(List<Widget> children) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: children);

final displayEntries = <GalleryEntry>[
  GalleryEntry(
    'Badges',
    (context) => _wrap([
      for (final variant in IBadgeVariant.values.where((v) => v != IBadgeVariant.error && v != IBadgeVariant.none))
        IBadge(variant: variant, child: Text(variant.name)),
      const IBadge(variant: IBadgeVariant.success, dot: true, child: Text('Paid')),
      Holds(true, (context, shown, set) {
        if (!shown) return IButton(size: IspaSize.sm, onPressed: () => set(true), child: const Text('Show filter'));
        return IBadge(variant: IBadgeVariant.primary, dismissible: true, onDismiss: () => set(false), child: const Text('In stock'));
      }),
    ]),
  ),
  GalleryEntry(
    'Badge counts',
    (context) => Wrap(
      spacing: 24,
      runSpacing: 16,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        IBadgeCount(
          count: 12,
          child: IButton(onPressed: () {}, child: const Text('Inbox')),
        ),
        IBadgeCount(
          count: 250,
          child: IButton(onPressed: () {}, child: const Text('Orders')),
        ),
        IBadgeCount(
          dot: true,
          semanticLabel: 'New messages',
          child: IButton(shape: IButtonShape.square, semanticLabel: 'Messages', onPressed: () {}, icon: const IIcon(IspaIcons.list)),
        ),
        const IBadgeCount(status: IBadgeCountStatus.success, text: 'Open'),
        const IBadgeCount(status: IBadgeCountStatus.processing, text: 'Packing'),
      ],
    ),
  ),
  GalleryEntry(
    'Tags',
    (context) => _wrap([
      const ITag(child: Text('Draft')),
      const ITag(tone: ITagTone.success, child: Text('Delivered')),
      const ITag(tone: ITagTone.processing, child: Text('Shipping')),
      const ITag(tone: ITagTone.warning, child: Text('Late')),
      const ITag(tone: ITagTone.error, child: Text('Refused')),
      const ITag(tone: ITagTone.magenta, child: Text('Gift')),
      const ITag(tone: ITagTone.cyan, child: Text('Online')),
      const ITag(tone: ITagTone.purple, icon: IIcon(IspaIcons.star), child: Text('VIP')),
      const ITag(color: Color(0xFF1E3A8A), child: Text('Wholesale')),
      const ITag(closable: true, child: Text('Hanoi')),
      const ITag(tone: ITagTone.blue, closable: true, child: Text('This week')),
    ]),
  ),
  GalleryEntry(
    'Avatars',
    (context) => _wrap(const [
      IAvatar(alt: 'Guest', size: IspaSize.sm),
      IAvatar(alt: 'Lan Tran', child: Text('LT')),
      IAvatar(alt: 'Minh Vo', size: IspaSize.lg, child: Text('MV')),
      IAvatar(alt: 'Head office', size: IspaSize.lg, shape: IAvatarShape.square, child: Text('HQ')),
    ]),
  ),
  GalleryEntry(
    'People on the task',
    (context) => const IAvatarGroup(
      items: [
        IAvatarGroupItem(name: 'Lan Tran'),
        IAvatarGroupItem(name: 'Minh Vo'),
        IAvatarGroupItem(name: 'An Le'),
        IAvatarGroupItem(name: 'Binh Pham'),
        IAvatarGroupItem(name: 'Chi Do'),
        IAvatarGroupItem(name: 'Dung Ho'),
      ],
    ),
  ),
  GalleryEntry(
    'Cards',
    (context) => _stack([
      ICard(
        title: const Text('Delivery'),
        extra: IButton(size: IspaSize.sm, variant: IButtonVariant.link, onPressed: () {}, child: const Text('Edit')),
        child: const Text('12 Hang Bac, Hoan Kiem, Hanoi. Leave the parcel with the guard.'),
      ),
      ICard(padding: const EdgeInsets.all(16), onPressed: () {}, child: const Text('Press the whole card')),
      const ICard(size: IspaDensity.small, title: Text('Today'), loading: true),
    ]),
  ),
  GalleryEntry(
    'Dividers',
    (context) => const Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Items in your order'),
        IDivider(),
        Text('Delivery and payment'),
        IDivider(orientation: IDividerOrientation.left, child: Text('Older orders')),
        IDivider(dashed: true, child: Text('or')),
        Row(
          children: [
            Text('Edit'),
            IDivider(type: IDividerType.vertical),
            Text('Copy'),
            IDivider(type: IDividerType.vertical),
            Text('Print'),
          ],
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Nothing to show',
    (context) => _stack([
      IEmpty(
        title: 'No orders yet',
        description: 'Orders show here as soon as a customer buys something.',
        action: IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Share your shop')),
      ),
      const IEmpty(simple: true),
    ]),
  ),
  GalleryEntry(
    'Result of a payment',
    (context) => IResult(
      status: IResultStatus.success,
      title: const Text('Payment received'),
      subTitle: const Text('Order 2041 will be packed today.'),
      extra: _wrap([
        IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('View order')),
        IButton(onPressed: () {}, child: const Text('New sale')),
      ]),
    ),
  ),
  GalleryEntry(
    'A page that is not there',
    (context) => const IResult(
      status: IResultStatus.notFound,
      title: Text('Page not found'),
      child: Text('The product may have been removed from the shop.'),
    ),
  ),
  GalleryEntry('Skeleton', (context) => _stack(const [ISkeleton(avatar: true), ISkeleton(lines: 2)])),
  GalleryEntry(
    'Spinners',
    (context) => const Wrap(
      spacing: 24,
      runSpacing: 12,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        ISpin(size: IspaSize.sm),
        ISpin(),
        ISpin(size: IspaSize.lg),
        ISpin(tip: 'Fetching orders'),
      ],
    ),
  ),
  GalleryEntry(
    'Loading over content',
    (context) => Holds(
      true,
      (context, spinning, set) => _stack([
        ISpin(
          spinning: spinning,
          tip: 'Updating prices',
          child: const ICard(
            size: IspaDensity.small,
            title: Text('Price list'),
            child: Text('Coffee beans, 500 g\nGreen tea, 100 g\nHoney, 350 ml'),
          ),
        ),
        IButton(onPressed: () => set(!spinning), child: Text(spinning ? 'Stop' : 'Update again')),
      ]),
    ),
  ),
  GalleryEntry(
    'Progress',
    (context) => _stack([
      const IProgress(percent: 35, label: 'Upload'),
      const IProgress(percent: 100),
      const IProgress(percent: 62, status: IProgressStatus.exception),
      const IProgress(percent: 80, strokeColor: IProgressColor.warning, size: IspaSize.sm, label: 'Storage used'),
      _wrap(const [
        IProgress(percent: 68, type: IProgressType.circle),
        IProgress(percent: 100, type: IProgressType.circle, size: IspaSize.sm),
      ]),
    ]),
  ),
  GalleryEntry(
    'Alerts',
    (context) => _stack(const [
      IAlert(child: Text('The shop is closed on Sunday.')),
      IAlert(variant: IAlertVariant.info, child: Text('A new price list is available.')),
      IAlert(variant: IAlertVariant.success, dismissible: true, child: Text('Your changes are saved.')),
      IAlert(variant: IAlertVariant.danger, accent: true, child: Text('The card was declined.')),
    ]),
  ),
  GalleryEntry(
    'Alert with a title and an action',
    (context) => IAlert(
      variant: IAlertVariant.warning,
      title: const Text('Low stock'),
      dismissible: true,
      action: IButton(size: IspaSize.sm, onPressed: () {}, child: const Text('Restock')),
      child: const Text('Three products are almost sold out.'),
    ),
  ),
  GalleryEntry(
    'Action bars',
    (context) => _stack([
      IActionBar(
        open: true,
        actions: [
          IButton(variant: IButtonVariant.ghost, onPressed: () {}, child: const Text('Discard')),
          IButton(variant: IButtonVariant.primary, onPressed: () {}, child: const Text('Save')),
        ],
      ),
      Holds(
        3,
        (context, count, set) => count == 0
            ? IButton(onPressed: () => set(3), child: const Text('Select products'))
            : IActionBar(
                open: true,
                variant: IActionBarVariant.bulk,
                count: count,
                actions: [
                  IButton(variant: IButtonVariant.ghost, onPressed: () => set(0), child: const Text('Clear')),
                  IButton(danger: true, onPressed: () {}, child: const Text('Delete')),
                ],
              ),
      ),
    ]),
  ),
  GalleryEntry(
    'Needs attention',
    (context) => IAttentionStrip(
      items: [
        IAttentionItem(
          key: 'orders_waiting',
          count: 4,
          label: 'Orders waiting to be packed',
          description: 'They are late after 5 pm.',
          onPressed: () {},
        ),
        IAttentionItem(
          key: 'payment_setup',
          count: true,
          label: 'Card payments are not set up',
          tone: IAttentionTone.danger,
          primary: true,
          action: 'Set up',
          onPressed: () {},
        ),
        IAttentionItem(key: 'reviews_to_answer', count: 2, onPressed: () {}),
      ],
    ),
  ),
];
