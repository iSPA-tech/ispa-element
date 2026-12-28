import 'package:flutter/gestures.dart' show DeviceGestureSettings;
import 'package:flutter/semantics.dart' show CustomSemanticsAction;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../core/numbers.dart';
import '../foundation/icon.dart';
import '../foundation/overlay.dart';
import '../foundation/pressable.dart';
import '../foundation/ring.dart';
import '../foundation/size.dart';
import '../theme/theme.dart';
import 'i_spin.dart';

/// One picture of a lightbox.
@immutable
class ILightboxImage {
  const ILightboxImage({required this.image, required this.alt, this.caption});

  final ImageProvider image;

  /// What a screen reader says for the picture.
  final String alt;

  /// Under the picture.
  final String? caption;
}

const _white = Color(0xFFFFFFFF);

/// Only the status bar: the bar at the bottom has a colour of the app's own behind its buttons.
SystemUiOverlayStyle _statusBar(Brightness background) => SystemUiOverlayStyle(
  statusBarBrightness: background,
  statusBarIconBrightness: background == Brightness.dark ? Brightness.light : Brightness.dark,
);
const _zoomIcon = IspaIconData(
  'M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z'
  'm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z',
);

/// Full screen pictures on black, with previous and next, a counter and a caption. Open it with [ILightbox.show].
///
/// A swipe to the side changes the picture and wraps at the ends, a pinch or a double tap zooms, a drag down closes it.
///
/// Contract: packages/contracts/components/lightbox.md
class ILightbox extends StatefulWidget {
  const ILightbox({super.key, required this.images, this.initialIndex = 0});

  final List<ILightboxImage> images;
  final int initialIndex;

  /// Opens the pictures over the page. It ends when the person closes them.
  static Future<void> show(BuildContext context, {required List<ILightboxImage> images, int initialIndex = 0}) {
    if (images.isEmpty) return Future.value();
    return showIspaPanel<void>(
      context,
      side: IspaSide.center,
      builder: (_) => ILightbox(images: images, initialIndex: initialIndex),
    );
  }

  @override
  State<ILightbox> createState() => _ILightboxState();
}

class _ILightboxState extends State<ILightbox> with SingleTickerProviderStateMixin {
  // Far from the start of an endless list of pages, so that it can be swiped both ways from the first picture.
  late int _page = widget.images.length > 1 ? widget.images.length * 1000 + wrapIndex(widget.initialIndex, widget.images.length) : 0;
  late final _pages = PageController(initialPage: _page);
  final _zoom = TransformationController();
  late final AnimationController _movement;
  Matrix4Tween? _way;
  bool _zoomed = false;
  int _fingers = 0;
  double _drag = 0;
  Offset _tapped = Offset.zero;
  Size _stage = Size.zero;

  Brightness _behind = Brightness.light;

  int get _index => wrapIndex(_page, widget.images.length);

  @override
  void initState() {
    super.initState();
    _movement = AnimationController(vsync: this)..addListener(() => _zoom.value = _way!.evaluate(_movement));
    _zoom.addListener(() {
      final zoomed = _zoom.value.getMaxScaleOnAxis() > 1.01;
      if (zoomed != _zoomed) setState(() => _zoomed = zoomed);
    });
  }

  /// The status bar goes back to the page. One with an app bar sets its own, later in the same frame; any other would keep the light one.
  @override
  void deactivate() {
    SystemChrome.setSystemUIOverlayStyle(_statusBar(_behind));
    super.deactivate();
  }

  @override
  void dispose() {
    _movement.dispose();
    _zoom.dispose();
    _pages.dispose();
    super.dispose();
  }

  /// Between 1 and 2 around [point], a place in the stage.
  void _toggleZoom(Offset point) {
    final scale = nextZoom(_zoomed ? 2 : 1).toDouble();
    final target = Matrix4.identity()
      ..translateByDouble(point.dx * (1 - scale), point.dy * (1 - scale), 0, 1)
      ..scaleByDouble(scale, scale, 1, 1);
    final duration = IspaTheme.durationOf(context, (m) => m.base);
    if (duration == Duration.zero) {
      _zoom.value = target;
      return;
    }
    _way = Matrix4Tween(begin: _zoom.value, end: target);
    _movement
      ..duration = duration
      ..forward(from: 0);
  }

  void _move(int by) {
    if (widget.images.length < 2) return;
    final duration = IspaTheme.durationOf(context, (m) => m.base);
    duration == Duration.zero
        ? _pages.jumpToPage(_page + by)
        : _pages.animateToPage(_page + by, duration: duration, curve: IspaTheme.of(context).motion.standardCurve);
  }

  Widget _round(IspaIconData icon, String label, VoidCallback onPressed, {bool? toggled}) => DecoratedBox(
    decoration: const BoxDecoration(color: Color(0x80000000), shape: BoxShape.circle),
    child: IspaIconButton(icon: IIcon(icon), label: label, color: _white, size: 44, iconSize: 24, toggled: toggled, onPressed: onPressed),
  );

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    _behind = theme.brightness;
    final texts = IspaTheme.textsOf(context);
    final total = widget.images.length;
    final current = widget.images[_index];
    final safe = ispaSafeInsets(context);
    final wide = MediaQuery.sizeOf(context).width >= 600;
    final still = _zoomed || _fingers > 1;
    final counter = texts('ispa.lightbox.counter', '{n} of {total}', {'n': _index + 1, 'total': total});
    final stage = LayoutBuilder(
      builder: (context, constraints) {
        _stage = constraints.biggest;
        return Listener(
          onPointerDown: (_) => setState(() => _fingers++),
          onPointerUp: (_) => setState(() => _fingers--),
          onPointerCancel: (_) => setState(() => _fingers--),
          child: GestureDetector(
            excludeFromSemantics: true,
            onDoubleTapDown: (d) => _tapped = d.localPosition,
            onDoubleTap: () => _toggleZoom(_tapped),
            // Only a zoomed picture is without them. Taking them away when a second finger lands would end a gesture in the middle of a build.
            onVerticalDragUpdate: _zoomed ? null : (d) => _fingers > 1 ? null : setState(() => _drag += d.delta.dy),
            onVerticalDragCancel: _zoomed ? null : () => setState(() => _drag = 0),
            onVerticalDragEnd: _zoomed
                ? null
                : (d) {
                    if (_drag > 100 || (_drag > 0 && d.primaryVelocity! > 700)) {
                      Navigator.of(context).pop();
                    } else {
                      setState(() => _drag = 0);
                    }
                  },
            child: Transform.translate(
              offset: Offset(0, _drag > 0 ? _drag : 0),
              child: PageView.builder(
                controller: _pages,
                physics: still ? const NeverScrollableScrollPhysics() : null,
                itemCount: total > 1 ? null : 1,
                onPageChanged: (page) {
                  _movement.stop();
                  _zoom.value = Matrix4.identity();
                  setState(() => _page = page);
                },
                itemBuilder: (context, page) {
                  final picture = widget.images[wrapIndex(page, total)];
                  // The viewer takes a finger that moves more than twice this in one step, before the pages see it, so that a quick flick would
                  // do nothing. With one finger there is nothing to move until the picture is zoomed; two fingers still zoom.
                  const never = DeviceGestureSettings(touchSlop: 1e6);
                  final media = MediaQuery.of(context);
                  // The buttons to the other pictures stand only on a wide screen, and a swipe belongs to the screen reader.
                  return MergeSemantics(
                    child: Semantics(
                      customSemanticsActions: total < 2
                          ? null
                          : {
                              CustomSemanticsAction(label: texts('ispa.lightbox.next', 'Next image')): () => _move(1),
                              CustomSemanticsAction(label: texts('ispa.lightbox.prev', 'Previous image')): () => _move(-1),
                            },
                      child: MediaQuery(
                        data: _zoomed ? media : media.copyWith(gestureSettings: never),
                        child: InteractiveViewer(
                          transformationController: page == _page ? _zoom : null,
                          panEnabled: _zoomed,
                          maxScale: 4,
                          child: SizedBox.expand(
                            child: Image(
                              image: picture.image,
                              fit: BoxFit.contain,
                              semanticLabel: picture.alt,
                              frameBuilder: (_, child, frame, atOnce) => atOnce || frame != null
                                  ? child
                                  : const Center(
                                      child: ISpin(
                                        size: IspaSize.lg,
                                        indicator: IspaRing(size: 32, color: _white),
                                      ),
                                    ),
                              errorBuilder: (context, _, _) => Center(
                                child: IIcon(IspaIcons.image, size: 48, color: _white, label: picture.alt),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        );
      },
    );
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () => _move(-1),
        const SingleActivator(LogicalKeyboardKey.arrowRight): () => _move(1),
        const CharacterActivator('+'): () {
          if (!_zoomed) _toggleZoom(_stage.center(Offset.zero));
        },
        const CharacterActivator('-'): () {
          if (_zoomed) _toggleZoom(Offset.zero);
        },
      },
      child: Focus(
        autofocus: true,
        child: Semantics(
          namesRoute: true,
          label: current.caption ?? current.alt,
          explicitChildNodes: true,
          child: AnnotatedRegion(
            value: _statusBar(Brightness.dark),
            child: ColoredBox(
              // The page behind shows through while the picture is pulled away.
              color: const Color(0xFF000000).withValues(alpha: (1 - _drag / 400).clamp(0.4, 1.0)),
              child: Padding(
                padding: safe,
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(8),
                      child: Row(
                        children: [
                          _round(
                            _zoomIcon,
                            texts('ispa.lightbox.zoom', 'Zoom'),
                            () => _toggleZoom(_stage.center(Offset.zero)),
                            toggled: _zoomed,
                          ),
                          const Spacer(),
                          _round(IspaIcons.close, texts('ispa.lightbox.close', 'Close'), () => Navigator.of(context).pop()),
                        ],
                      ),
                    ),
                    Expanded(
                      child: Stack(
                        children: [
                          Positioned.fill(child: stage),
                          if (wide && total > 1) ...[
                            Positioned(
                              left: 8,
                              top: 0,
                              bottom: 0,
                              child: Center(
                                child: _round(IspaIcons.chevronLeft, texts('ispa.lightbox.prev', 'Previous image'), () => _move(-1)),
                              ),
                            ),
                            Positioned(
                              right: 8,
                              top: 0,
                              bottom: 0,
                              child: Center(
                                child: _round(IspaIcons.chevronRight, texts('ispa.lightbox.next', 'Next image'), () => _move(1)),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    // Large text scrolls, so that the picture keeps its room.
                    ConstrainedBox(
                      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.3),
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                        child: SizedBox(
                          width: double.infinity,
                          child: Column(
                            spacing: 4,
                            children: [
                              if (current.caption case final caption?)
                                Text(
                                  caption,
                                  textAlign: TextAlign.center,
                                  style: theme.text(15, color: _white),
                                ),
                              Semantics(
                                liveRegion: true,
                                child: Text(counter, style: theme.text(13, color: const Color(0xB3FFFFFF), tabular: true)),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
