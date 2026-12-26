import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element_example/gallery.dart';
import 'package:ispa_element_example/main.dart';

import 'app.dart';

/// A folder for a picture of every page: `flutter test test/gallery_test.dart --dart-define=SHOTS=/tmp/shots`.
const _shots = String.fromEnvironment('SHOTS');

Widget _show(List<GalleryEntry> entries, {bool dark = false, double textScale = 1, TextDirection direction = TextDirection.ltr}) => testApp(
  Builder(
    builder: (context) => SingleChildScrollView(
      child: Padding(padding: const EdgeInsets.all(16), child: GalleryList(entries)),
    ),
  ),
  dark: dark,
  textScale: textScale,
  direction: direction,
  toaster: true,
);

void main() {
  for (final MapEntry(key: name, value: entries) in galleryPages.entries) {
    group(name, () {
      for (final entry in entries) {
        testWidgets(entry.name, (tester) async {
          await checkPage(tester, ({dark = false, textScale = 1, direction = TextDirection.ltr}) {
            return _show([entry], dark: dark, textScale: textScale, direction: direction);
          });
        });
      }

      testWidgets('picture', (tester) async {
        for (final dark in [false, true]) {
          final page = RepaintBoundary(
            key: const ValueKey('shot'),
            child: _show(entries, dark: dark),
          );
          await pumpPage(tester, const Size(390, 6000), page);
          final list = tester.getSize(find.byType(GalleryList)).height + 32;
          await pumpPage(tester, Size(390, list.clamp(200, 12000)), page);
          await savePicture(tester, '$_shots/${name.toLowerCase().replaceAll(' ', '-')}-${dark ? 'dark' : 'light'}.png');
        }
        await closePage(tester);
      }, skip: _shots.isEmpty || entries.isEmpty);
    });
  }
}
