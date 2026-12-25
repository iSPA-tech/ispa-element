import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/ispa_element.dart';
import 'package:ispa_element_example/gallery.dart';
import 'package:ispa_element_example/main.dart';

/// A folder for a picture of every page: `flutter test test/gallery_test.dart --dart-define=SHOTS=/tmp/shots`.
const _shots = String.fromEnvironment('SHOTS');

final _light = IspaThemeData.light(fontFamily: 'Roboto');
final _dark = IspaThemeData.dark(fontFamily: 'Roboto');

Widget _show(List<GalleryEntry> entries, {bool dark = false, double textScale = 1, TextDirection direction = TextDirection.ltr}) =>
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
            child: IToaster(child: navigator!),
          ),
        ),
      ),
      home: Builder(
        builder: (context) {
          final theme = IspaTheme.of(context);
          return ColoredBox(
            color: theme.colors.bg,
            child: DefaultTextStyle(
              style: theme.text(16, height: 1.5),
              child: SingleChildScrollView(
                child: Padding(padding: const EdgeInsets.all(16), child: GalleryList(entries)),
              ),
            ),
          );
        },
      ),
    );

void main() {
  for (final MapEntry(key: name, value: entries) in galleryPages.entries) {
    group(name, () {
      Future<void> pump(WidgetTester tester, Size size, Widget page) async {
        tester.view
          ..physicalSize = size
          ..devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        await tester.pumpWidget(page);
        await tester.pump(const Duration(milliseconds: 300));
      }

      for (final entry in entries) {
        testWidgets(entry.name, (tester) async {
          final semantics = tester.ensureSemantics();
          for (final dark in [false, true]) {
            await pump(tester, const Size(390, 1600), _show([entry], dark: dark));
            await expectLater(tester, meetsGuideline(textContrastGuideline));
            await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
            await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
          }
          await pump(tester, const Size(320, 640), _show([entry], textScale: 2));
          expect(tester.takeException(), isNull, reason: 'at 320 wide with text twice as large');
          await pump(tester, const Size(390, 844), _show([entry], direction: TextDirection.rtl));
          expect(tester.takeException(), isNull, reason: 'from right to left');
          await tester.pumpWidget(const SizedBox());
          await tester.pump(const Duration(minutes: 1));
          semantics.dispose();
        });
      }

      testWidgets('picture', (tester) async {
        for (final dark in [false, true]) {
          final page = RepaintBoundary(
            key: const ValueKey('shot'),
            child: _show(entries, dark: dark),
          );
          await pump(tester, const Size(390, 6000), page);
          final list = tester.getSize(find.byType(GalleryList)).height + 32;
          await pump(tester, Size(390, list.clamp(200, 12000)), page);
          await tester.runAsync(() async {
            final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('shot')));
            final image = await boundary.toImage(pixelRatio: 2);
            final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
            File('$_shots/${name.toLowerCase().replaceAll(' ', '-')}-${dark ? 'dark' : 'light'}.png')
              ..parent.createSync(recursive: true)
              ..writeAsBytesSync(bytes!.buffer.asUint8List());
          });
        }
        await tester.pumpWidget(const SizedBox());
        await tester.pump(const Duration(minutes: 1));
      }, skip: _shots.isEmpty || entries.isEmpty);
    });
  }
}
