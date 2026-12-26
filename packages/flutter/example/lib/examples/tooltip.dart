import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TooltipExample extends StatelessWidget {
  const TooltipExample({super.key});

  @override
  Widget build(BuildContext context) => ITooltip(
    // Shows on a long press, or when a mouse rests on the button.
    text: 'Copy the link to this order',
    child: IButton(shape: IButtonShape.square, semanticLabel: 'Copy link', icon: const IIcon(IspaIcons.copy), onPressed: () {}),
  );
}
