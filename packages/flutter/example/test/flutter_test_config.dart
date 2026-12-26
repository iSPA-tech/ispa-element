import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// Loads Roboto, which comes with Flutter: in the font of the tests every letter is a square, twice as wide as text on a phone.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  final folder = '${Platform.environment['FLUTTER_ROOT']}/bin/cache/artifacts/material_fonts';
  final loader = FontLoader('Roboto');
  for (final weight in ['Regular', 'Medium', 'Bold']) {
    loader.addFont(File('$folder/Roboto-$weight.ttf').readAsBytes().then((bytes) => ByteData.sublistView(bytes)));
  }
  await loader.load();
  await testMain();
}
