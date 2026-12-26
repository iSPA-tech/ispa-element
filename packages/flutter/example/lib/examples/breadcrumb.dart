import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class BreadcrumbExample extends StatelessWidget {
  const BreadcrumbExample({super.key});

  @override
  Widget build(BuildContext context) => IBreadcrumb(
    items: [
      ICrumb('Home', onPressed: () {}),
      ICrumb('Kitchen', onPressed: () {}),
      const ICrumb('Stoneware mug, 350 ml'),
    ],
  );
}
