import 'dart:async';
import 'dart:ui' show SemanticsRole;

import 'package:flutter/widgets.dart';

import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_button.dart';
import 'i_input.dart';

/// The look of the OK button of a modal. `neutral` is the `default` of the contract.
enum IModalOkType { primary, danger, neutral }

/// Dialog over the page with a title, a body and OK and Cancel buttons. Open it with [IModal.show], or ask a question with
/// [IModal.confirm].
///
/// OK waits for [onOk] and then closes, unless it gives false or fails. Cancel, the close button, the back gesture and a tap on the dark
/// area close it and call [onCancel]; while OK works they do nothing, because the outcome is not known. The page can still pop it.
///
/// Contract: packages/contracts/components/modal.md
/// Contract: packages/contracts/components/confirm.md
class IModal extends StatefulWidget {
  const IModal({
    super.key,
    this.title,
    this.child,
    this.footer,
    this.showFooter = true,
    this.okText,
    this.cancelText,
    this.okType = IModalOkType.primary,
    this.okEnabled = true,
    this.confirmLoading = false,
    this.closable = true,
    this.maskClosable = true,
    this.size = IspaSize.base,
    this.onOk,
    this.onCancel,
  }) : _question = false,
       _confirmText = '',
       _result = null;

  const IModal._question({
    required this.title,
    required this.child,
    required this.okText,
    required this.cancelText,
    required this.okType,
    required this.onOk,
    required this._confirmText,
    required this._result,
  }) : footer = null,
       showFooter = true,
       okEnabled = true,
       confirmLoading = false,
       closable = false,
       maskClosable = false,
       size = IspaSize.sm,
       onCancel = null,
       _question = true;

  const IModal._shown({
    required this.title,
    required this.child,
    required this.footer,
    required this.showFooter,
    required this.okText,
    required this.cancelText,
    required this.okType,
    required this.okEnabled,
    required this.confirmLoading,
    required this.closable,
    required this.maskClosable,
    required this.size,
    required this.onOk,
    required this.onCancel,
    required this._result,
  }) : _question = false,
       _confirmText = '';

  final String? title;

  /// The body.
  final Widget? child;

  /// Takes the place of the Cancel and OK buttons.
  final Widget? footer;
  final bool showFooter;
  final String? okText;
  final String? cancelText;
  final IModalOkType okType;
  final bool okEnabled;

  /// Keeps OK busy, for work that [onOk] does not wait for.
  final bool confirmLoading;
  final bool closable;

  /// A tap on the dark area closes it.
  final bool maskClosable;

  /// The width on a large screen: 360, 520, 640 or 720.
  final IspaSize size;

  /// Runs on OK. While a returned future runs the button is busy. Giving false, or failing, keeps the dialog open.
  final FutureOr<void> Function()? onOk;
  final VoidCallback? onCancel;

  /// A short question: an alert dialog that a tap beside it does not close.
  final bool _question;
  final String _confirmText;

  /// What the route is closed with on OK, from what [onOk] gave.
  final Object? Function(Object?)? _result;

  /// Opens a modal in the middle of the screen. It gives what [onOk] gave, or true when it gave nothing and [T] takes a bool, and null when
  /// it was cancelled.
  static Future<T?> show<T>(
    BuildContext context, {
    String? title,
    Widget? child,
    Widget? footer,
    bool showFooter = true,
    String? okText,
    String? cancelText,
    IModalOkType okType = IModalOkType.primary,
    bool okEnabled = true,
    bool confirmLoading = false,
    bool closable = true,
    bool maskClosable = true,
    IspaSize size = IspaSize.base,
    FutureOr<void> Function()? onOk,
    VoidCallback? onCancel,
  }) => showIspaPanel<T>(
    context,
    side: IspaSide.center,
    label: title,
    builder: (context) => IModal._shown(
      title: title,
      footer: footer,
      showFooter: showFooter,
      okText: okText,
      cancelText: cancelText,
      okType: okType,
      okEnabled: okEnabled,
      confirmLoading: confirmLoading,
      closable: closable,
      maskClosable: maskClosable,
      size: size,
      onOk: onOk,
      onCancel: onCancel,
      result: _resultFor<T>,
      child: child,
    ),
  );

  /// Asks a question. It gives true after OK and false otherwise. With [confirmText] the person has to type that text before OK works.
  static Future<bool> confirm(
    BuildContext context, {
    required String title,
    String? content,
    String? okText,
    String? cancelText,
    bool danger = false,
    String? confirmText,
    FutureOr<void> Function()? onOk,
  }) async {
    final texts = IspaTheme.textsOf(context);
    final answer = await showIspaPanel<bool>(
      context,
      side: IspaSide.center,
      label: title,
      builder: (context) => IModal._question(
        title: title,
        okText: okText ?? texts('ispa.confirm.ok', 'OK'),
        cancelText: cancelText ?? texts('ispa.confirm.cancel', 'Cancel'),
        okType: danger ? IModalOkType.danger : IModalOkType.primary,
        onOk: onOk,
        confirmText: confirmText?.trim() ?? '',
        // A value of onOk does not change the answer: OK is yes.
        result: (_) => true,
        child: content == null ? null : Text(content),
      ),
    );
    return answer ?? false;
  }

  static Object? _resultFor<T>(Object? value) => value != null && value is T ? value : (true is T ? true : null);

  @override
  State<IModal> createState() => _IModalState();
}

class _IModalState extends State<IModal> {
  bool _waiting = false;
  bool _answered = false;
  String _typed = '';

  bool get _busy => _waiting || widget.confirmLoading;
  bool get _enabled => widget.okEnabled && (widget._confirmText.isEmpty || _typed.trim() == widget._confirmText);
  IspaPanelRoute<Object?>? get _route => switch (ModalRoute.of(context)) {
    final IspaPanelRoute<Object?> route => route,
    _ => null,
  };

  Future<void> _ok() async {
    if (_busy || !_enabled) return;
    final route = _route;
    var value = widget.onOk?.call() as Object?;
    if (value is Future) {
      setState(() => _waiting = true);
      try {
        value = await value;
      } catch (_) {
        // The app reports its own error. The dialog stays, so that the person can try again.
        if (mounted) setState(() => _waiting = false);
        return;
      }
      if (!mounted) return;
      setState(() => _waiting = false);
    }
    if (value == false || route == null || !route.isActive) return;
    _answered = true;
    final result = widget._result?.call(value) ?? (widget._result == null ? value ?? true : null);
    // Another dialog may lie on top by now.
    route.isCurrent ? route.navigator!.pop(result) : route.navigator!.removeRoute(route, result);
  }

  void _cancel() {
    // In a dialog the pop reports the cancel, as the back gesture does.
    _route == null ? widget.onCancel?.call() : Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    final colors = theme.colors;
    final texts = IspaTheme.textsOf(context);
    final shown = _route != null;
    final close = widget.closable
        ? IspaIconButton(icon: const IIcon(IspaIcons.close), label: texts('ispa.modal.close', 'Close'), onPressed: _busy ? null : _cancel)
        : null;
    final header = widget.title == null && close == null
        ? null
        : Padding(
            padding: EdgeInsetsDirectional.only(start: 20, end: close == null ? 20 : 8, top: close == null ? 20 : 8),
            child: Row(
              children: [
                Expanded(
                  child: Semantics(
                    header: true,
                    child: Text(widget.title ?? '', style: theme.text(18, weight: FontWeight.w600, height: 1.35)),
                  ),
                ),
                ?close,
              ],
            ),
          );
    final expected = widget._confirmText;
    final field = expected.isEmpty ? null : texts('ispa.confirm.type-to-confirm', 'Type {text} to confirm', {'text': expected});
    final body = Padding(
      padding: EdgeInsets.fromLTRB(20, header == null ? 20 : 8, 20, 0),
      child: DefaultTextStyle(
        style: theme.text(15, color: widget._question ? colors.inkMuted : colors.ink, height: 1.5),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ?widget.child,
            if (field != null) ...[
              const SizedBox(height: 16),
              ExcludeSemantics(child: Text(field, style: theme.text(15))),
              const SizedBox(height: 6),
              IInput(
                label: field,
                autofocus: true,
                autocorrect: false,
                enableSuggestions: false,
                onChanged: (text) => setState(() => _typed = text),
                onSubmitted: (_) => _ok(),
              ),
            ],
          ],
        ),
      ),
    );
    final footer = !widget.showFooter
        ? null
        : widget.footer ??
              Wrap(
                alignment: WrapAlignment.end,
                spacing: 8,
                children: [
                  IButton(
                    autofocus: widget._question && expected.isEmpty && widget.okType == IModalOkType.danger,
                    onPressed: _busy ? null : _cancel,
                    child: Text(widget.cancelText ?? texts('ispa.modal.cancel', 'Cancel')),
                  ),
                  IButton(
                    variant: switch (widget.okType) {
                      IModalOkType.primary => IButtonVariant.primary,
                      // A question that destroys has a soft red button; a form keeps a red plain one.
                      IModalOkType.danger => widget._question ? IButtonVariant.danger : IButtonVariant.neutral,
                      IModalOkType.neutral => IButtonVariant.neutral,
                    },
                    danger: widget.okType == IModalOkType.danger && !widget._question,
                    autofocus: widget._question && expected.isEmpty && widget.okType != IModalOkType.danger,
                    loading: _busy,
                    onPressed: _enabled ? _ok : null,
                    child: Text(widget.okText ?? texts('ispa.modal.ok', 'OK')),
                  ),
                ],
              );
    final end = Padding(
      padding: const EdgeInsets.all(20).copyWith(top: footer == null ? 0 : 16),
      child: SizedBox(width: double.infinity, child: footer),
    );
    final card = ConstrainedBox(
      constraints: BoxConstraints(
        maxWidth: switch (widget.size) {
          IspaSize.xs || IspaSize.sm => 360,
          IspaSize.base => 520,
          IspaSize.md => 640,
          IspaSize.lg => 720,
        },
        maxHeight: shown ? MediaQuery.sizeOf(context).height * 0.85 : double.infinity,
      ),
      child: Semantics(
        role: widget._question ? SemanticsRole.alertDialog : SemanticsRole.dialog,
        container: true,
        explicitChildNodes: true,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: colors.surface,
            borderRadius: BorderRadius.circular(theme.cardRadius),
            border: Border.all(color: colors.border),
            boxShadow: theme.shadow,
          ),
          child: LayoutBuilder(
            builder: (context, constraints) {
              // With little room, as over a keyboard, the title and the buttons scroll with the body.
              if (constraints.maxHeight < 400) {
                return SingleChildScrollView(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [?header, body, end]),
                );
              }
              return Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ?header,
                  Flexible(child: SingleChildScrollView(child: body)),
                  end,
                ],
              );
            },
          ),
        ),
      ),
    );
    if (!shown) return card;
    return PopScope<Object?>(
      canPop: !_busy,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop && !_answered) widget.onCancel?.call();
      },
      child: Stack(
        fit: StackFit.expand,
        children: [
          // Keeps a tap beside the dialog away from the dark area of the route, which would close it.
          if (!widget.maskClosable) GestureDetector(behavior: HitTestBehavior.opaque, excludeFromSemantics: true, onTap: () {}),
          AnimatedPadding(
            duration: IspaTheme.durationOf(context, (m) => m.fast),
            padding: ispaSafeInsets(context) + const EdgeInsets.all(16),
            child: Center(child: card),
          ),
        ],
      ),
    );
  }
}
