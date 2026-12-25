import 'dart:math' as math;
import 'dart:ui' show SemanticsRole;

import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';

/// Panel that slides in from an edge of the screen, with a title, a body that scrolls and an optional footer. Open it with [IDrawer.show].
///
/// From the bottom it is a sheet. It closes with its close button, the back gesture, a tap on the dark area and a drag back to its edge.
///
/// Contract: packages/contracts/components/drawer.md
class IDrawer extends StatelessWidget {
  const IDrawer({super.key, this.side = IspaSide.bottom, this.title, required this.child, this.footer, this.closable = true})
    : assert(side != IspaSide.center, 'A panel in the middle is an IModal.');

  final IspaSide side;
  final String? title;
  final Widget child;
  final Widget? footer;
  final bool closable;

  /// Opens a drawer and gives what it is closed with. Pass [child], or [builder] for a body or a footer that closes it.
  static Future<T?> show<T>(
    BuildContext context, {
    IspaSide side = IspaSide.bottom,
    String? title,
    Widget? child,
    WidgetBuilder? builder,
    Widget? footer,
    bool closable = true,
    bool maskClosable = true,
  }) {
    assert((child == null) != (builder == null), 'Pass a child or a builder.');
    return showIspaPanel<T>(
      context,
      side: side,
      label: title,
      dismissible: maskClosable,
      builder: (context) => IDrawer(
        side: side,
        title: title,
        footer: footer,
        closable: closable,
        child: child ?? Builder(builder: builder!),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (side == IspaSide.bottom) {
      return Semantics(
        role: SemanticsRole.dialog,
        container: true,
        explicitChildNodes: true,
        child: IspaSheet(title: title, footer: footer, showClose: closable, child: child),
      );
    }
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final safe = ispaSafeInsets(context);
    final screen = MediaQuery.sizeOf(context);
    final line = BorderSide(color: colors.border);
    final upright = side != IspaSide.top;
    final header = title == null && !closable
        ? null
        : DecoratedBox(
            decoration: BoxDecoration(border: Border(bottom: line)),
            child: Padding(
              padding: EdgeInsetsDirectional.only(start: closable ? 8 : 20, end: 20, top: 8, bottom: 8),
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 48),
                child: Row(
                  spacing: 4,
                  children: [
                    if (closable)
                      IspaIconButton(
                        icon: const IIcon(IspaIcons.close),
                        label: IspaTheme.textsOf(context)('ispa.drawer.close', 'Close'),
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    Expanded(
                      child: Semantics(
                        header: true,
                        child: Text(title ?? '', style: theme.text(18, weight: FontWeight.w600, height: 1.35)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
    final body = Padding(padding: const EdgeInsets.all(20), child: child);
    final end = footer == null
        ? null
        : DecoratedBox(
            decoration: BoxDecoration(border: Border(top: line)),
            child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), child: footer),
          );
    final corner = Radius.circular(theme.cardRadius + 4);
    final panel = DecoratedBox(
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: switch (side) {
          IspaSide.left => BorderRadius.horizontal(right: corner),
          IspaSide.right => BorderRadius.horizontal(left: corner),
          _ => BorderRadius.vertical(bottom: corner),
        },
        boxShadow: theme.shadow,
      ),
      child: Padding(
        // Only the edges that the panel touches.
        padding: EdgeInsets.fromLTRB(
          side == IspaSide.right ? 0 : safe.left,
          safe.top,
          side == IspaSide.left ? 0 : safe.right,
          upright ? safe.bottom : 0,
        ),
        child: LayoutBuilder(
          builder: (context, constraints) {
            if (constraints.maxHeight < 320) {
              return SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [?header, body, ?end],
                ),
              );
            }
            final scroll = SingleChildScrollView(child: body);
            return Column(
              mainAxisSize: upright ? MainAxisSize.max : MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                ?header,
                upright ? Expanded(child: scroll) : Flexible(child: scroll),
                ?end,
              ],
            );
          },
        ),
      ),
    );
    return Semantics(
      role: SemanticsRole.dialog,
      container: true,
      explicitChildNodes: true,
      child: upright
          ? SizedBox(width: math.min(378, screen.width * 0.85), height: double.infinity, child: panel)
          : ConstrainedBox(
              constraints: BoxConstraints(maxHeight: math.min(screen.height * 0.85, screen.height - safe.bottom)),
              child: SizedBox(width: double.infinity, child: panel),
            ),
    );
  }
}
