import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ispa_element/ispa_element.dart';
import 'package:ispa_element_example/examples/action_bar.dart';
import 'package:ispa_element_example/examples/alert.dart';
import 'package:ispa_element_example/examples/attention_strip.dart';
import 'package:ispa_element_example/examples/avatar.dart';
import 'package:ispa_element_example/examples/avatar_group.dart';
import 'package:ispa_element_example/examples/badge.dart';
import 'package:ispa_element_example/examples/badge_count.dart';
import 'package:ispa_element_example/examples/breadcrumb.dart';
import 'package:ispa_element_example/examples/button.dart';
import 'package:ispa_element_example/examples/card.dart';
import 'package:ispa_element_example/examples/checkbox.dart';
import 'package:ispa_element_example/examples/checkbox_group.dart';
import 'package:ispa_element_example/examples/chip_group.dart';
import 'package:ispa_element_example/examples/collapse.dart';
import 'package:ispa_element_example/examples/copy_button.dart';
import 'package:ispa_element_example/examples/count.dart';
import 'package:ispa_element_example/examples/countdown.dart';
import 'package:ispa_element_example/examples/date_picker.dart';
import 'package:ispa_element_example/examples/descriptions.dart';
import 'package:ispa_element_example/examples/divider.dart';
import 'package:ispa_element_example/examples/drawer.dart';
import 'package:ispa_element_example/examples/editable_text.dart';
import 'package:ispa_element_example/examples/empty.dart';
import 'package:ispa_element_example/examples/form_item.dart';
import 'package:ispa_element_example/examples/icon.dart';
import 'package:ispa_element_example/examples/input.dart';
import 'package:ispa_element_example/examples/input_number.dart';
import 'package:ispa_element_example/examples/lightbox.dart';
import 'package:ispa_element_example/examples/list.dart';
import 'package:ispa_element_example/examples/modal.dart';
import 'package:ispa_element_example/examples/pagination.dart';
import 'package:ispa_element_example/examples/popconfirm.dart';
import 'package:ispa_element_example/examples/popover.dart';
import 'package:ispa_element_example/examples/progress.dart';
import 'package:ispa_element_example/examples/qr_code.dart';
import 'package:ispa_element_example/examples/radio_group.dart';
import 'package:ispa_element_example/examples/range_picker.dart';
import 'package:ispa_element_example/examples/rate.dart';
import 'package:ispa_element_example/examples/rating_summary.dart';
import 'package:ispa_element_example/examples/read_more.dart';
import 'package:ispa_element_example/examples/result.dart';
import 'package:ispa_element_example/examples/segmented.dart';
import 'package:ispa_element_example/examples/select.dart';
import 'package:ispa_element_example/examples/skeleton.dart';
import 'package:ispa_element_example/examples/slider.dart';
import 'package:ispa_element_example/examples/spin.dart';
import 'package:ispa_element_example/examples/stat_strip.dart';
import 'package:ispa_element_example/examples/stat_tile.dart';
import 'package:ispa_element_example/examples/statistic.dart';
import 'package:ispa_element_example/examples/steps.dart';
import 'package:ispa_element_example/examples/switch.dart';
import 'package:ispa_element_example/examples/table.dart';
import 'package:ispa_element_example/examples/tabs.dart';
import 'package:ispa_element_example/examples/tag.dart';
import 'package:ispa_element_example/examples/textarea.dart';
import 'package:ispa_element_example/examples/time_picker.dart';
import 'package:ispa_element_example/examples/time_range_picker.dart';
import 'package:ispa_element_example/examples/timeline.dart';
import 'package:ispa_element_example/examples/toast.dart';
import 'package:ispa_element_example/examples/toggle_button.dart';
import 'package:ispa_element_example/examples/tooltip.dart';
import 'package:ispa_element_example/examples/tree.dart';
import 'package:ispa_element_example/examples/usage_meter.dart';

import 'app.dart';

/// A folder for two pictures of every example: `flutter test test/examples_test.dart --dart-define=EXAMPLE_SHOTS=/tmp/shots`.
const _shots = String.fromEnvironment('EXAMPLE_SHOTS');

/// The examples of the documentation site: the id of a component to the code on its page.
const _examples = <String, Widget>{
  'action-bar': ActionBarExample(),
  'alert': AlertExample(),
  'attention-strip': AttentionStripExample(),
  'avatar': AvatarExample(),
  'avatar-group': AvatarGroupExample(),
  'badge': BadgeExample(),
  'badge-count': BadgeCountExample(),
  'breadcrumb': BreadcrumbExample(),
  'button': ButtonExample(),
  'card': CardExample(),
  'checkbox': CheckboxExample(),
  'checkbox-group': CheckboxGroupExample(),
  'chip-group': ChipGroupExample(),
  'collapse': CollapseExample(),
  'copy-button': CopyButtonExample(),
  'count': CountExample(),
  'countdown': CountdownExample(),
  'date-picker': DatePickerExample(),
  'descriptions': DescriptionsExample(),
  'divider': DividerExample(),
  'drawer': DrawerExample(),
  'editable-text': EditableTextExample(),
  'empty': EmptyExample(),
  'form-item': FormItemExample(),
  'icon': IconExample(),
  'input': InputExample(),
  'input-number': InputNumberExample(),
  'lightbox': LightboxExample(),
  'list': ListExample(),
  'modal': ModalExample(),
  'pagination': PaginationExample(),
  'popconfirm': PopconfirmExample(),
  'popover': PopoverExample(),
  'progress': ProgressExample(),
  'qr-code': QrCodeExample(),
  'radio-group': RadioGroupExample(),
  'range-picker': RangePickerExample(),
  'rate': RateExample(),
  'rating-summary': RatingSummaryExample(),
  'read-more': ReadMoreExample(),
  'result': ResultExample(),
  'segmented': SegmentedExample(),
  'select': SelectExample(),
  'skeleton': SkeletonExample(),
  'slider': SliderExample(),
  'spin': SpinExample(),
  'stat-strip': StatStripExample(),
  'stat-tile': StatTileExample(),
  'statistic': StatisticExample(),
  'steps': StepsExample(),
  'switch': SwitchExample(),
  'table': TableExample(),
  'tabs': TabsExample(),
  'tag': TagExample(),
  'textarea': TextareaExample(),
  'time-picker': TimePickerExample(),
  'time-range-picker': TimeRangePickerExample(),
  'timeline': TimelineExample(),
  'toast': ToastExample(),
  'toggle-button': ToggleButtonExample(),
  'tooltip': TooltipExample(),
  'tree': TreeExample(),
  'usage-meter': UsageMeterExample(),
};

Future<void> _tap(WidgetTester tester, String text) => tester.tap(find.text(text));

/// What has to be pressed before an example shows its component.
final _openers = <String, Future<void> Function(WidgetTester tester)>{
  'date-picker': (tester) => tester.tap(find.byType(IDatePicker)),
  'drawer': (tester) => _tap(tester, 'Order details'),
  'lightbox': (tester) => _tap(tester, 'See the photos'),
  'modal': (tester) => _tap(tester, 'Rename'),
  'popconfirm': (tester) => _tap(tester, 'Remove item'),
  'popover': (tester) => tester.tap(find.byType(IPopover)),
  'range-picker': (tester) => tester.tap(find.byType(IRangePicker)),
  'select': (tester) => tester.tap(find.byType(ISelect<String>).last),
  'time-picker': (tester) => tester.tap(find.byType(ITimePicker)),
  'time-range-picker': (tester) => tester.tap(find.byType(ITimeRangePicker)),
  'toast': (tester) async {
    await _tap(tester, 'Save order');
    await _tap(tester, 'Archive product');
  },
  'tooltip': (tester) => tester.longPress(find.byType(IButton)),
};

/// Small panels beside their button: in the middle of the screen they have room on every side.
const _centred = {'popover', 'tooltip'};

Widget _scrolled(Widget example, {bool dark = false, double textScale = 1, TextDirection direction = TextDirection.ltr}) => testApp(
  SingleChildScrollView(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: KeyedSubtree(key: const ValueKey('example'), child: example),
    ),
  ),
  dark: dark,
  textScale: textScale,
  direction: direction,
);

Future<void> _picture(WidgetTester tester, String id, Widget example) async {
  final open = _openers[id];
  // The sample asks the network for its photos, which a test does not have.
  if (id == 'lightbox') {
    example = const LightboxExample(
      photos: [
        ILightboxImage(image: _Drawn(Color(0xFF0E7490)), alt: 'A white mug', caption: 'Stoneware mug, 350 ml'),
        ILightboxImage(image: _Drawn(Color(0xFF166534)), alt: 'A coffee shop', caption: 'Our shop in Hanoi'),
      ],
    );
  }
  // Without this a shadow is painted as a solid black edge.
  debugDisableShadows = false;
  try {
    for (final dark in [false, true]) {
      final theme = dark ? 'dark' : 'light';
      Widget shot(Widget app) => RepaintBoundary(key: const ValueKey('shot'), child: app);
      if (open == null) {
        final page = shot(_scrolled(example, dark: dark));
        await pumpPage(tester, const Size(390, 3000), page, pixelRatio: 2);
        final height = tester.getSize(find.byKey(const ValueKey('example'))).height + 48;
        await pumpPage(tester, Size(390, height.ceilToDouble()), page, pixelRatio: 2);
      } else {
        final page = shot(
          testApp(
            Padding(
              padding: const EdgeInsets.all(24),
              child: Align(alignment: _centred.contains(id) ? Alignment.center : Alignment.topCenter, child: example),
            ),
            dark: dark,
          ),
        );
        await pumpPage(tester, const Size(390, 640), page, pixelRatio: 2);
        await open(tester);
        for (var i = 0; i < 4; i++) {
          await tester.pump(const Duration(milliseconds: 150));
        }
      }
      expect(tester.takeException(), isNull);
      await savePicture(tester, '$_shots/$id-$theme.png');
      await closePage(tester);
    }
  } finally {
    debugDisableShadows = true;
  }
}

void main() {
  test('the map has every file of lib/examples', () {
    final files = [
      for (final file in Directory('lib/examples').listSync()) file.uri.pathSegments.last.replaceAll('.dart', '').replaceAll('_', '-'),
    ];
    expect(_examples.keys, unorderedEquals(files));
  });

  for (final MapEntry(key: id, value: example) in _examples.entries) {
    group(id, () {
      testWidgets('accessible, narrow and from right to left', (tester) async {
        await checkPage(tester, ({dark = false, textScale = 1, direction = TextDirection.ltr}) {
          return _scrolled(example, dark: dark, textScale: textScale, direction: direction);
        });
      });

      testWidgets('picture', (tester) => _picture(tester, id, example), skip: _shots.isEmpty);
    });
  }
}

/// A photo drawn here.
class _Drawn extends ImageProvider<_Drawn> {
  const _Drawn(this.color);

  final Color color;

  @override
  Future<_Drawn> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(_Drawn key, ImageDecoderCallback decode) {
    final recorder = ui.PictureRecorder();
    Canvas(recorder)
      ..drawColor(color, BlendMode.src)
      ..drawCircle(const Offset(400, 300), 160, Paint()..color = const Color(0xFFFDE68A));
    final picture = recorder.endRecording();
    final image = picture.toImageSync(800, 600);
    picture.dispose();
    return OneFrameImageStreamCompleter(SynchronousFuture(ImageInfo(image: image)));
  }
}
