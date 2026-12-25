import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:ispa_element/ispa_element.dart';

import 'gallery.dart';
import 'pages/buttons.dart';
import 'pages/choices.dart';
import 'pages/data.dart';
import 'pages/dates.dart';
import 'pages/display.dart';
import 'pages/fields.dart';
import 'pages/figures.dart';
import 'pages/overlays.dart';

void main() => runApp(const GalleryApp());

/// The pages of the gallery.
final galleryPages = <String, List<GalleryEntry>>{
  'Buttons': buttonEntries,
  'Display': displayEntries,
  'Figures': figuresEntries,
  'Choices': choicesEntries,
  'Fields': fieldsEntries,
  'Dates and times': datesEntries,
  'Dialogs and messages': overlaysEntries,
  'Table and tree': dataEntries,
};

class GalleryApp extends StatefulWidget {
  const GalleryApp({super.key});

  @override
  State<GalleryApp> createState() => _GalleryAppState();
}

class _GalleryAppState extends State<GalleryApp> {
  final _navigator = GlobalKey<NavigatorState>();
  bool? _dark;
  bool _large = false;
  bool _rightToLeft = false;

  void _open(String name) => _navigator.currentState!.push(
    PageRouteBuilder<void>(
      transitionDuration: const Duration(milliseconds: 250),
      pageBuilder: (context, _, _) => _Page(title: name, child: GalleryList(galleryPages[name]!)),
      transitionsBuilder: (context, animation, _, child) => SlideTransition(
        position: Tween(
          begin: const Offset(1, 0),
          end: Offset.zero,
        ).animate(CurvedAnimation(parent: animation, curve: Curves.easeOutCubic)),
        child: child,
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => WidgetsApp(
    title: 'iSPA Element',
    color: const Color(0xFF006F83),
    navigatorKey: _navigator,
    supportedLocales: const [Locale('en'), Locale('vi')],
    localizationsDelegates: const [GlobalWidgetsLocalizations.delegate],
    pageRouteBuilder: <T>(settings, builder) => PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
    builder: (context, navigator) {
      final media = MediaQuery.of(context);
      final dark = _dark ?? media.platformBrightness == Brightness.dark;
      return MediaQuery(
        data: _large ? media.copyWith(textScaler: const TextScaler.linear(1.6)) : media,
        child: IspaTheme(
          brightness: dark ? Brightness.dark : Brightness.light,
          child: Directionality(
            textDirection: _rightToLeft ? TextDirection.rtl : TextDirection.ltr,
            child: AnnotatedRegion(
              value: dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
              child: IToaster(child: navigator!),
            ),
          ),
        ),
      );
    },
    home: Builder(
      builder: (context) => _Page(
        title: 'iSPA Element',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              children: [
                _toggle('Dark', IspaTheme.of(context).isDark, (on) => _dark = on),
                _toggle('Large text', _large, (on) => _large = on),
                _toggle('Right to left', _rightToLeft, (on) => _rightToLeft = on),
              ],
            ),
            const SizedBox(height: 16),
            for (final name in galleryPages.keys)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: IButton(
                  block: true,
                  size: IspaSize.lg,
                  trailing: const IIcon(IspaIcons.chevronRight),
                  onPressed: () => _open(name),
                  child: Text(name),
                ),
              ),
          ],
        ),
      ),
    ),
  );

  Widget _toggle(String name, bool on, ValueChanged<bool> change) => Semantics(
    toggled: on,
    child: IButton(
      size: IspaSize.sm,
      variant: on ? IButtonVariant.primary : IButtonVariant.neutral,
      onPressed: () => setState(() => change(!on)),
      child: Text(name),
    ),
  );
}

class _Page extends StatelessWidget {
  const _Page({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    return ColoredBox(
      color: theme.colors.bg,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              child: Row(
                children: [
                  if (Navigator.of(context).canPop())
                    IButton(
                      variant: IButtonVariant.ghost,
                      shape: IButtonShape.round,
                      semanticLabel: 'Back',
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const IIcon(IspaIcons.chevronLeft, size: 24),
                    )
                  else
                    const SizedBox(width: 8, height: 48),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(title, style: theme.text(22, weight: FontWeight.w600)),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                padding: EdgeInsets.fromLTRB(16, 8, 16, 24 + MediaQuery.paddingOf(context).bottom),
                child: DefaultTextStyle(style: theme.text(16, height: 1.5), child: child),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
