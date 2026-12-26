import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TimelineExample extends StatelessWidget {
  const TimelineExample({super.key});

  @override
  Widget build(BuildContext context) => const ITimeline(
    children: [
      ITimelineItem(color: ITimelineColor.success, child: Text('Order placed, 09:12')),
      ITimelineItem(color: ITimelineColor.success, child: Text('Payment received, 09:15')),
      ITimelineItem(child: Text('Packed and waiting for the courier')),
      ITimelineItem(color: ITimelineColor.gray, child: Text('Delivery')),
    ],
  );
}
