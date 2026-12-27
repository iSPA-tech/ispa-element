import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class ListExample extends StatefulWidget {
  const ListExample({super.key});

  @override
  State<ListExample> createState() => _ListExampleState();
}

class _ListExampleState extends State<ListExample> {
  bool _sound = true;

  @override
  Widget build(BuildContext context) => IList(
    title: 'Notifications',
    children: [
      IListItem(leading: const IIcon(IspaIcons.clock), title: 'Daily summary', description: 'Every day at 6:00', onPressed: () {}),
      IListItem(
        title: 'Sound',
        trailing: ISwitch(value: _sound, onChanged: (on) => setState(() => _sound = on), label: 'Sound'),
      ),
      IListItem(title: 'Turn off everything', danger: true, onPressed: () {}),
    ],
  );
}
