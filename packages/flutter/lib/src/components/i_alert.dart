import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/pressable.dart';
import '../theme/theme.dart';

/// The colours of an alert. `neutral` is the `default` of the contract; `error` is the same as `danger`.
enum IAlertVariant { neutral, info, success, warning, danger, error, none }

/// Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
///
/// Contract: packages/contracts/components/alert.md
class IAlert extends StatefulWidget {
  const IAlert({
    super.key,
    this.variant = IAlertVariant.neutral,
    this.title,
    this.child,
    this.accent = false,
    this.showIcon = true,
    this.action,
    this.dismissible = false,
    this.open,
    this.onClose,
  });

  /// [IAlertVariant.none] has no fill and takes the text colour around it.
  final IAlertVariant variant;

  /// A heading. It makes the box and the icon larger.
  final Widget? title;

  /// The message.
  final Widget? child;

  /// A bar in the colour of the variant at the start.
  final bool accent;
  final bool showIcon;

  /// At the end, such as a small button. It goes under the message when there is no room beside it.
  final Widget? action;
  final bool dismissible;

  /// Shown or not. Null lets the alert hide itself when it is dismissed.
  final bool? open;

  /// The dismiss button was pressed.
  final VoidCallback? onClose;

  @override
  State<IAlert> createState() => _IAlertState();
}

class _IAlertState extends State<IAlert> with SingleTickerProviderStateMixin {
  bool _dismissed = false;
  late final _shown = AnimationController(vsync: this, value: _open ? 1 : 0)..addStatusListener((_) => setState(() {}));

  bool get _open => widget.open ?? !_dismissed;

  void _move() {
    _shown.duration = IspaTheme.durationOf(context, (m) => m.base);
    _open ? _shown.forward() : _shown.reverse();
  }

  void _dismiss() {
    if (widget.open == null) {
      _dismissed = true;
      _move();
    }
    widget.onClose?.call();
  }

  @override
  void didUpdateWidget(IAlert old) {
    super.didUpdateWidget(old);
    if (old.open != widget.open) _move();
  }

  @override
  void dispose() {
    _shown.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_open && _shown.isDismissed) return const SizedBox.shrink();
    final theme = IspaTheme.of(context);
    final c = theme.colors;
    const clear = Color(0x00000000);
    final (String tone, Color fill, Color ink, Color bar) = switch (widget.variant) {
      IAlertVariant.neutral => ('default', c.surfaceSunken, c.ink, c.borderStrong),
      IAlertVariant.info => ('info', c.infoSoft, c.infoInk, c.info),
      IAlertVariant.success => ('success', c.successSoft, c.successInk, c.success),
      IAlertVariant.warning => ('warning', c.warningSoft, c.warningInk, c.warning),
      IAlertVariant.danger || IAlertVariant.error => ('danger', c.dangerSoft, c.dangerInk, c.danger),
      IAlertVariant.none => ('default', clear, DefaultTextStyle.of(context).style.color ?? c.ink, c.borderStrong),
    };
    final rich = widget.title != null;
    final side = rich ? 20.0 : 12.0;
    final vertical = rich ? 16.0 : (widget.dismissible || widget.action != null ? 0.0 : 10.0);

    final body = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 4,
      children: [
        if (rich)
          DefaultTextStyle(
            style: theme.text(17, weight: FontWeight.w500, color: ink, height: 1.4),
            child: widget.title!,
          ),
        if (widget.child != null) widget.child!,
      ],
    );
    final box = Container(
      width: double.infinity,
      constraints: const BoxConstraints(minHeight: 44),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(theme.radius)),
      foregroundDecoration: widget.variant == IAlertVariant.neutral
          ? BoxDecoration(
              borderRadius: BorderRadius.circular(theme.radius),
              border: Border.all(color: c.border),
            )
          : null,
      child: Stack(
        children: [
          if (widget.accent) PositionedDirectional(start: 0, top: 0, bottom: 0, width: 4, child: ColoredBox(color: bar)),
          Padding(
            padding: EdgeInsetsDirectional.fromSTEB(side + (widget.accent ? 4 : 0), vertical, widget.dismissible ? 2 : side, vertical),
            child: IconTheme(
              data: IconThemeData(size: rich ? 24 : 18, color: ink),
              child: DefaultTextStyle(
                style: theme.text(15, color: ink, height: 1.45),
                child: Row(
                  crossAxisAlignment: rich ? CrossAxisAlignment.start : CrossAxisAlignment.center,
                  children: [
                    if (widget.showIcon)
                      Padding(
                        padding: EdgeInsetsDirectional.only(end: rich ? 12 : 8),
                        child: IIcon(IspaIcons.status(tone)),
                      ),
                    Expanded(
                      child: widget.action == null
                          ? body
                          : Wrap(
                              alignment: WrapAlignment.spaceBetween,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              spacing: 12,
                              children: [body, widget.action!],
                            ),
                    ),
                    if (widget.dismissible)
                      IspaIconButton(
                        icon: const IIcon(IspaIcons.close),
                        label: IspaTheme.textsOf(context)('ispa.alert.dismiss', 'Dismiss'),
                        iconSize: 20,
                        color: ink,
                        onPressed: _dismiss,
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
    final size = CurvedAnimation(parent: _shown, curve: theme.motion.standardCurve);
    return SizeTransition(
      sizeFactor: size,
      alignment: AlignmentDirectional.topStart,
      child: FadeTransition(
        opacity: size,
        child: Semantics(container: true, liveRegion: true, child: box),
      ),
    );
  }
}
