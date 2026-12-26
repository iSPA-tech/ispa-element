import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class PaginationExample extends StatefulWidget {
  const PaginationExample({super.key});

  @override
  State<PaginationExample> createState() => _PaginationExampleState();
}

class _PaginationExampleState extends State<PaginationExample> {
  int _page = 3;

  @override
  Widget build(BuildContext context) => IPagination(
    current: _page,
    pageSize: 20,
    total: 385,
    showTotal: (total, range) => '${range.first}-${range.last} of $total orders',
    onChanged: (page) => setState(() => _page = page),
  );
}
