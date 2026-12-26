import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/ispa_element.dart';

final _light = IspaThemeData.light(fontFamily: 'Roboto');
final _dark = IspaThemeData.dark(fontFamily: 'Roboto');

/// An app around [home], on the page colour of the theme.
Widget testApp(Widget home, {bool dark = false, double textScale = 1, TextDirection direction = TextDirection.ltr, bool toaster = false}) =>
    WidgetsApp(
      color: const Color(0xFF006F83),
      debugShowCheckedModeBanner: false,
      pageRouteBuilder: <T>(settings, builder) => PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
      builder: (context, navigator) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(textScale), disableAnimations: true),
        child: IspaTheme(
          light: _light,
          dark: _dark,
          brightness: dark ? Brightness.dark : Brightness.light,
          child: Directionality(
            textDirection: direction,
            child: toaster ? IToaster(child: navigator!) : navigator!,
          ),
        ),
      ),
      home: Builder(
        builder: (context) {
          final theme = IspaTheme.of(context);
          return ColoredBox(
            color: theme.colors.bg,
            child: DefaultTextStyle(style: theme.text(16, height: 1.5), child: home),
          );
        },
      ),
    );

/// Shows [page] on a screen of [size].
Future<void> pumpPage(WidgetTester tester, Size size, Widget page, {double pixelRatio = 1}) async {
  tester.view
    ..physicalSize = size * pixelRatio
    ..devicePixelRatio = pixelRatio;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(page);
  await tester.pump(const Duration(milliseconds: 300));
}

/// Contrast, tap targets and labels in light and dark, then a narrow screen with large text, then from right to left.
Future<void> checkPage(WidgetTester tester, Widget Function({bool dark, double textScale, TextDirection direction}) page) async {
  final semantics = tester.ensureSemantics();
  for (final dark in [false, true]) {
    await pumpPage(tester, const Size(390, 1600), page(dark: dark));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
  }
  await pumpPage(tester, const Size(320, 640), page(textScale: 2));
  expect(tester.takeException(), isNull, reason: 'at 320 wide with text twice as large');
  await pumpPage(tester, const Size(390, 844), page(direction: TextDirection.rtl));
  expect(tester.takeException(), isNull, reason: 'from right to left');
  await closePage(tester);
  semantics.dispose();
}

/// Removes the page and lets its timers run out.
Future<void> closePage(WidgetTester tester) async {
  await tester.pumpWidget(const SizedBox());
  await tester.pump(const Duration(minutes: 1));
}

/// Writes what is inside the [RepaintBoundary] with the key `shot` to a PNG file.
Future<void> savePicture(WidgetTester tester, String path) => tester.runAsync(() async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('shot')));
  final image = await boundary.toImage(pixelRatio: 2);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  File(path)
    ..parent.createSync(recursive: true)
    ..writeAsBytesSync(bytes!.buffer.asUint8List());
});
