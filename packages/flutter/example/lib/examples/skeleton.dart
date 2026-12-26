import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class SkeletonExample extends StatefulWidget {
  const SkeletonExample({super.key});

  @override
  State<SkeletonExample> createState() => _SkeletonExampleState();
}

class _SkeletonExampleState extends State<SkeletonExample> {
  bool _loading = true;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 12,
    children: [
      ISkeleton(avatar: true, lines: 2, loading: _loading, child: const Text('Linh Tran ordered 3 items, 5 minutes ago.')),
      IButton(onPressed: () => setState(() => _loading = !_loading), child: Text(_loading ? 'Show the order' : 'Load again')),
    ],
  );
}
