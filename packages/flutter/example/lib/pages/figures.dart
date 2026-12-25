import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

final figuresEntries = <GalleryEntry>[
  GalleryEntry(
    'Statistic',
    (context) => const Wrap(
      spacing: 32,
      runSpacing: 16,
      children: [
        IStatistic(title: Text('Orders today'), value: 1284),
        IStatistic(title: Text('Average basket'), value: 342000, suffix: Text('₫')),
        IStatistic(title: Text('Opening hours'), value: '8 to 18'),
      ],
    ),
  ),
  GalleryEntry(
    'Count and odometer',
    (context) => Holds<int>(
      12480,
      (context, visits, change) => Wrap(
        spacing: 16,
        runSpacing: 8,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          ICount(
            value: visits,
            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
          ),
          ICount(
            value: visits,
            mode: ICountMode.odometer,
            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
          ),
          IButton(size: IspaSize.sm, onPressed: () => change(visits + math.Random().nextInt(900) + 100), child: const Text('New visitors')),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Countdown to the end of a sale',
    (context) => ICountdown(to: DateTime.now().add(const Duration(days: 2, hours: 5)), label: 'Sale ends'),
  ),
  GalleryEntry(
    'Countdown, flip cards, and one that is over',
    (context) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 16,
      children: [
        ICountdown(
          to: DateTime.now().add(const Duration(hours: 3, minutes: 20)),
          units: const [CountdownUnit.hours, CountdownUnit.minutes, CountdownUnit.seconds],
          look: ICountdownLook.flip,
          showDate: false,
        ),
        ICountdown(to: DateTime(2025, 3, 1, 9), units: const [CountdownUnit.days, CountdownUnit.hours]),
      ],
    ),
  ),
  GalleryEntry(
    'Stat tiles',
    (context) => Column(
      spacing: 12,
      children: [
        IStatTile(
          label: 'Revenue this month',
          value: 128400000,
          format: IStatFormat.currency,
          previous: 112000000,
          spark: const [4, 6, 5, 9, 8, 12],
          onPressed: () {},
        ),
        const IStatTile(
          label: 'Orders waiting',
          value: 14,
          delta: 8,
          reverse: true,
          tone: IStatTone.warning,
          valueTone: IStatTone.warning,
          badge: 'Ship today',
        ),
        const IStatTile(label: 'Storage used', value: 72.5, format: IStatFormat.percent, meter: 72.5, description: Text('36 GB of 50 GB')),
      ],
    ),
  ),
  GalleryEntry(
    'Stat strip',
    (context) => const IStatStrip(
      cols: 3,
      children: [
        IStatTile(label: 'Visitors', value: 8421, delta: 3.2),
        IStatTile(label: 'Returns', value: 3, tone: IStatTone.danger, valueTone: IStatTone.danger),
        IStatTile(label: 'New customers', value: 96, delta: 0),
      ],
    ),
  ),
  GalleryEntry(
    'Stat strip with an odd last tile',
    (context) => const IStatStrip(
      cols: 4,
      children: [
        IStatTile(label: 'Open', value: 12),
        IStatTile(label: 'Paid', value: 48),
        IStatTile(label: 'Refunded', value: 0, tone: IStatTone.danger),
      ],
    ),
  ),
  GalleryEntry(
    'Usage meter',
    (context) => const Column(
      spacing: 24,
      children: [
        IUsageMeter(
          label: 'Storage',
          unit: 'GB',
          max: 50,
          segments: [
            IUsageMeterSegment('Photos', 18, color: IUsageMeterColor.primary),
            IUsageMeterSegment('Documents', 7, color: IUsageMeterColor.info),
            IUsageMeterSegment('Backups', 4, color: IUsageMeterColor.neutral),
          ],
        ),
        IUsageMeter(label: 'Team seats', max: 10, segments: [IUsageMeterSegment('In use', 9)]),
        IUsageMeter(label: 'Monthly emails', max: 1000, segments: [IUsageMeterSegment('Sent', 1000)]),
      ],
    ),
  ),
  GalleryEntry(
    'Rating summary',
    (context) => const IRatingSummary(average: 4.5, count: 214, distribution: {5: 150, 4: 44, 3: 12, 2: 5, 1: 3}),
  ),
  GalleryEntry(
    'Rating summary as a filter',
    (context) => Holds<int?>(
      4,
      (context, star, change) => IRatingSummary(
        average: 4.2,
        count: 58,
        distribution: const {5: 30, 4: 18, 3: 6, 2: 3, 1: 1},
        filterable: true,
        value: star,
        onChanged: change,
      ),
    ),
  ),
  GalleryEntry(
    'Descriptions with borders',
    (context) => const IDescriptions(
      bordered: true,
      items: [
        IDescriptionsItem(label: 'Order', value: Text('#20418')),
        IDescriptionsItem(label: 'Customer', value: Text('Linh Tran')),
        IDescriptionsItem(label: 'Address', value: Text('12 Le Loi Street, Hue'), span: 2),
      ],
    ),
  ),
  GalleryEntry(
    'Descriptions',
    (context) => const IDescriptions(
      size: IDescriptionsSize.small,
      items: [
        IDescriptionsItem(label: 'Plan', value: Text('Business')),
        IDescriptionsItem(label: 'Renews', value: Text('1 March 2027')),
        IDescriptionsItem(label: 'Payment', value: Text('Bank transfer, once a year')),
      ],
    ),
  ),
  GalleryEntry(
    'Timeline',
    (context) => const ITimeline(
      children: [
        ITimelineItem(color: ITimelineColor.success, child: Text('Order placed, 09:12')),
        ITimelineItem(color: ITimelineColor.success, child: Text('Payment received, 09:15')),
        ITimelineItem(child: Text('Packed and waiting for the courier. The label is printed and the parcel is on the shelf by the door.')),
        ITimelineItem(color: ITimelineColor.gray, child: Text('Delivery')),
      ],
    ),
  ),
  GalleryEntry(
    'Steps',
    (context) => const ISteps(
      current: 1,
      items: [
        IStep(title: 'Cart', description: '3 items'),
        IStep(title: 'Payment', description: 'Card or cash on delivery'),
        IStep(title: 'Delivery', subTitle: '2 days'),
      ],
    ),
  ),
  GalleryEntry(
    'Small steps with an error',
    (context) => const ISteps(
      current: 1,
      size: IStepsSize.small,
      status: IStepStatus.error,
      items: [
        IStep(title: 'Upload'),
        IStep(title: 'Check', description: 'Two rows have no price'),
        IStep(title: 'Publish'),
      ],
    ),
  ),
  GalleryEntry(
    'QR code',
    (context) => const Wrap(
      spacing: 16,
      runSpacing: 16,
      children: [
        IQrCode(value: 'https://ispa.tech', label: 'Website', size: 140),
        IQrCode(
          value: 'TICKET-2041',
          color: IQrColor.primary,
          size: 140,
          icon: IIcon(IspaIcons.star, color: Color(0xFF000000)),
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Read more',
    (context) => const IReadMore(
      'A hand-thrown stoneware mug with a matte glaze. It holds 350 ml, keeps coffee warm and goes in the dishwasher. '
      'Each one is shaped by hand, so the colour and the rim differ a little from mug to mug. We pack it in recycled paper.',
      lines: 2,
    ),
  ),
  GalleryEntry(
    'Copy button',
    (context) => const Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        ICopyButton(value: 'SPRING10', label: 'Copy code'),
        ICopyButton(value: 'https://ispa.tech', variant: IButtonVariant.primary),
        ICopyButton(value: 'x', variant: IButtonVariant.ghost, disabled: true),
      ],
    ),
  ),
  GalleryEntry(
    'Breadcrumb',
    (context) => IBreadcrumb(
      items: [
        ICrumb('Home', onPressed: () {}),
        ICrumb('Kitchen', onPressed: () {}),
        const ICrumb('Cups'),
        const ICrumb('Stoneware mug, 350 ml'),
      ],
    ),
  ),
  GalleryEntry(
    'Breadcrumb with slashes',
    (context) => IBreadcrumb(
      separator: IBreadcrumbSeparator.slash,
      items: [
        ICrumb('Settings', onPressed: () {}),
        const ICrumb('Billing'),
      ],
    ),
  ),
];
