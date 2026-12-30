import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class PaginationExample extends StatefulWidget {
  const PaginationExample({super.key});

  @override
  State<PaginationExample> createState() => _PaginationExampleState();
}

class _PaginationExampleState extends State<PaginationExample> {
  // Two fields: a new size may report the page too, before the next build.
  int _page = 3;
  int _size = 20;

  @override
  Widget build(BuildContext context) => IPagination(
    current: _page,
    pageSize: _size,
    total: 385,
    keepOnResize: IPaginationKeep.item,
    showTotal: (total, range) => '${range.first}-${range.last} of $total orders',
    onChanged: (page) => setState(() => _page = page),
    onPageSizeChanged: (size) => setState(() => _size = size),
  );
}
