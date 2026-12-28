import 'dart:ui' show CheckedState, Tristate;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/src/foundation/icon.dart';
import 'package:ispa_element/src/theme/theme.dart';

export 'package:flutter/widgets.dart';
export 'package:flutter_test/flutter_test.dart';
export 'package:ispa_element/src/foundation/field.dart';
export 'package:ispa_element/src/foundation/icon.dart';
export 'package:ispa_element/src/foundation/overlay.dart';
export 'package:ispa_element/src/foundation/pressable.dart';
export 'package:ispa_element/src/foundation/size.dart';
export 'package:ispa_element/src/theme/theme.dart';

final _light = IspaThemeData.light(fontFamily: 'Roboto');
final _dark = IspaThemeData.dark(fontFamily: 'Roboto');

/// Shows [child] in an app without Material or Cupertino, on a phone of [size]. The child stands at the top and gets the width of the
/// page; [builder] is for a child that needs a context below the app, to open a sheet.
Future<void> pumpIspa(
  WidgetTester tester,
  Widget child, {
  bool dark = false,
  double textScale = 1,
  Size size = const Size(390, 844),
  bool reducedMotion = false,
  Locale locale = const Locale('en', 'US'),
  TextDirection textDirection = TextDirection.ltr,
  IspaTranslate? t,
}) async {
  tester.view
    ..physicalSize = size
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    WidgetsApp(
      color: const Color(0xFF006F83),
      locale: locale,
      supportedLocales: [locale],
      localizationsDelegates: const [DefaultWidgetsLocalizations.delegate],
      debugShowCheckedModeBanner: false,
      pageRouteBuilder: <T>(settings, builder) => PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
      builder: (context, navigator) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(textScale), disableAnimations: reducedMotion),
        child: IspaTheme(
          brightness: dark ? Brightness.dark : Brightness.light,
          light: _light,
          dark: _dark,
          t: t,
          child: Directionality(textDirection: textDirection, child: navigator!),
        ),
      ),
      home: Builder(
        builder: (context) {
          final theme = IspaTheme.of(context);
          return ColoredBox(
            color: theme.colors.bg,
            child: DefaultTextStyle(
              style: theme.text(16),
              child: SingleChildScrollView(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [child]),
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}

/// The [IIcon]s that draw [icon].
Finder findIcon(IspaIconData icon) => find.byWidgetPredicate((widget) => widget is IIcon && widget.icon == icon, description: 'IIcon');

/// Presses a finger on [finder] and leaves it there, to look at the pressed state. Lift it with `up()`.
Future<TestGesture> press(WidgetTester tester, Finder finder) async {
  final gesture = await tester.startGesture(tester.getCenter(finder));
  await tester.pump(const Duration(milliseconds: 150));
  return gesture;
}

/// The colour that the first [DecoratedBox] with a [BoxDecoration] under [finder] is filled with.
Color? fillOf(WidgetTester tester, Finder finder) {
  final boxes = tester.widgetList<DecoratedBox>(find.descendant(of: finder, matching: find.byType(DecoratedBox)));
  return boxes.map((box) => box.decoration).whereType<BoxDecoration>().firstOrNull?.color;
}

/// A state on the wrong node: a phone calls a text field that is on or off a switch, and reads a state without a name to nobody.
void expectStatesOnControls(WidgetTester tester) {
  void visit(SemanticsNode node) {
    final data = node.getSemanticsData();
    final flags = data.flagsCollection;
    if (flags.isToggled != Tristate.none || flags.isChecked != CheckedState.none) {
      expect(flags.isTextField, isFalse, reason: '"${data.label}" is a text field and a switch');
      expect(data.label, isNotEmpty, reason: 'on or off, but it does not say what: $node');
    }
    node.visitChildren((child) {
      visit(child);
      return true;
    });
  }

  visit(tester.binding.renderViews.first.owner!.semanticsOwner!.rootSemanticsNode!);
}

/// Light and dark, large text on a small phone: no overflow, readable text, targets for a finger that have a name.
Future<void> expectAccessible(WidgetTester tester, Widget Function() build, {bool tapTargets = true}) async {
  final semantics = tester.ensureSemantics();
  for (final dark in [false, true]) {
    await pumpIspa(tester, build(), dark: dark, reducedMotion: true);
    await tester.pump(const Duration(milliseconds: 100));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    expectStatesOnControls(tester);
    if (tapTargets) {
      await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    }
  }
  await pumpIspa(tester, build(), textScale: 2, size: const Size(320, 640), reducedMotion: true);
  await tester.pump(const Duration(milliseconds: 100));
  expect(tester.takeException(), isNull, reason: 'at 320 wide with text twice as large');
  semantics.dispose();
}
