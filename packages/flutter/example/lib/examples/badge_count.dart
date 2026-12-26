import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class BadgeCountExample extends StatefulWidget {
  const BadgeCountExample({super.key});

  @override
  State<BadgeCountExample> createState() => _BadgeCountExampleState();
}

class _BadgeCountExampleState extends State<BadgeCountExample> {
  int _unread = 12;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 24,
    runSpacing: 16,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      IBadgeCount(
        count: _unread,
        child: IButton(onPressed: () => setState(() => _unread = 0), child: const Text('Inbox')),
      ),
      const IBadgeCount(status: IBadgeCountStatus.success, text: 'Shop is open'),
    ],
  );
}
