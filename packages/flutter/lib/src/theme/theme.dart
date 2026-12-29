import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import 'texts_vi.g.dart';
import 'tokens.g.dart';

export 'tokens.g.dart';

/// Gives the text for a key of the contracts (`ispa.input.clear`). Null keeps [fallback], the text of the component.
typedef IspaTranslate = String? Function(String key, String fallback);

/// The text for a key with its `{name}` places filled in.
typedef IspaText = String Function(String key, String fallback, [Map<String, Object?> params]);

double _luminance(Color c) => c.computeLuminance();

/// The WCAG contrast ratio of two opaque colours, 1 to 21.
double ispaContrast(Color a, Color b) {
  final (x, y) = (_luminance(a), _luminance(b));
  return (math.max(x, y) + 0.05) / (math.min(x, y) + 0.05);
}

Color _moveUntil(Color color, double step, bool Function(Color) good) {
  var hsl = HSLColor.fromColor(color);
  while (!good(hsl.toColor()) && (step < 0 ? hsl.lightness > 0 : hsl.lightness < 1)) {
    hsl = hsl.withLightness((hsl.lightness + step).clamp(0, 1));
  }
  return hsl.toColor();
}

extension IspaBrandColors on IspaColors {
  /// These colours with another primary colour. The text on it, the text in it and its soft fill are made from it, each readable on this theme.
  IspaColors withPrimary(Color primary) {
    final dark = _luminance(surface) < 0.5;
    final white = ispaContrast(primary, const Color(0xFFFFFFFF)) >= 4.5;
    final hsl = HSLColor.fromColor(primary);
    final ink = _moveUntil(primary, dark ? 0.02 : -0.02, (c) => ispaContrast(c, surface) >= 4.5 && ispaContrast(c, bg) >= 4.5);
    return copyWith(
      primary: primary,
      primaryHover: hsl.withLightness((hsl.lightness - 0.07).clamp(0, 1)).toColor(),
      primaryInk: ink,
      primarySoft: dark ? primary.withValues(alpha: 0.18) : Color.lerp(const Color(0xFFFFFFFF), primary, 0.1),
      onPrimary: white ? const Color(0xFFFFFFFF) : const Color(0xFF000000),
      focus: ink,
      chart1: primary,
    );
  }
}

/// The look of the components: colours, movement, corner radii, the size of the texts and of a touch target.
@immutable
class IspaThemeData {
  const IspaThemeData({
    required this.brightness,
    required this.colors,
    this.motion = IspaMotion.standard,
    this.fontFamily,
    this.radius = 8,
    this.cardRadius = 12,
    this.tapTarget = 48,
    this.textScale = 1,
  });

  factory IspaThemeData.light({Color? primary, IspaMotion motion = IspaMotion.standard, String? fontFamily}) => IspaThemeData(
    brightness: Brightness.light,
    colors: primary == null ? IspaColors.light : IspaColors.light.withPrimary(primary),
    motion: motion,
    fontFamily: fontFamily,
  );

  factory IspaThemeData.dark({Color? primary, IspaMotion motion = IspaMotion.standard, String? fontFamily}) => IspaThemeData(
    brightness: Brightness.dark,
    colors: primary == null ? IspaColors.dark : IspaColors.dark.withPrimary(primary),
    motion: motion,
    fontFamily: fontFamily,
  );

  final Brightness brightness;
  final IspaColors colors;
  final IspaMotion motion;

  /// Null takes the font around the components, with the letter spacing of the system font on Apple systems. Name the font of an app that has
  /// its own.
  final String? fontFamily;

  /// The corners of buttons and fields.
  final double radius;

  /// The corners of cards, dialogs and sheets.
  final double cardRadius;

  /// The least width and height that a finger gets, also when the control is drawn smaller.
  final double tapTarget;

  /// Makes every text of the components larger, for an app whose readers want that. The setting of the system comes on top of it.
  final double textScale;

  bool get isDark => brightness == Brightness.dark;

  /// A text style of the theme. It takes what it does not say from the text style around it.
  TextStyle text(double size, {FontWeight weight = FontWeight.w400, Color? color, double? height, bool tabular = false}) => TextStyle(
    fontFamily: fontFamily,
    fontSize: size * textScale,
    fontWeight: weight,
    color: color ?? colors.ink,
    height: height,
    letterSpacing: _tracking(size * textScale),
    decoration: TextDecoration.none,
    fontFeatures: tabular ? const [FontFeature.tabularFigures()] : null,
  );

  /// Apple's system font stands closer from 12 points up. Its own apps do that by themselves, Flutter does not.
  double _tracking(double size) => switch (defaultTargetPlatform) {
    TargetPlatform.iOS || TargetPlatform.macOS when fontFamily == null && !kIsWeb => ((12 - size) * 0.078).clamp(-0.45, 0),
    _ => 0,
  };

  /// The shadow of what floats: sheets, dialogs, popovers, toasts.
  List<BoxShadow> get shadow => [
    BoxShadow(color: Color(isDark ? 0x66000000 : 0x1F0F172A), blurRadius: 28, offset: const Offset(0, 12)),
    BoxShadow(color: Color(isDark ? 0x4D000000 : 0x140F172A), blurRadius: 8, offset: const Offset(0, 4)),
  ];

  /// What stands above a sunken track, such as the chosen segment. In the dark a little of the text colour lifts it; the colour of the edges
  /// would not do, because an app may have light ones, on which the text cannot be read.
  Color get raised => isDark ? Color.alphaBlend(colors.ink.withValues(alpha: 0.18), colors.surface) : colors.surface;

  /// The dark area behind a dialog or a sheet.
  Color get scrim => const Color(0x73000000);

  IspaThemeData copyWith({
    Brightness? brightness,
    IspaColors? colors,
    IspaMotion? motion,
    String? fontFamily,
    double? radius,
    double? cardRadius,
    double? tapTarget,
    double? textScale,
  }) => IspaThemeData(
    brightness: brightness ?? this.brightness,
    colors: colors ?? this.colors,
    motion: motion ?? this.motion,
    fontFamily: fontFamily ?? this.fontFamily,
    radius: radius ?? this.radius,
    cardRadius: cardRadius ?? this.cardRadius,
    tapTarget: tapTarget ?? this.tapTarget,
    textScale: textScale ?? this.textScale,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is IspaThemeData &&
          other.brightness == brightness &&
          other.colors == colors &&
          other.motion == motion &&
          other.fontFamily == fontFamily &&
          other.radius == radius &&
          other.cardRadius == cardRadius &&
          other.tapTarget == tapTarget &&
          other.textScale == textScale;

  @override
  int get hashCode => Object.hash(brightness, colors, motion, fontFamily, radius, cardRadius, tapTarget, textScale);
}

/// Gives the components below it their theme and their texts.
///
/// It is optional: without one the components take the default light or dark theme, by the setting of the system, and texts of their own,
/// which are Vietnamese in an app in Vietnamese and English in any other.
/// Inside an app with a theme switch of its own, pass [brightness].
class IspaTheme extends StatelessWidget {
  const IspaTheme({super.key, this.light, this.dark, this.brightness, this.t, required this.child});

  final IspaThemeData? light;
  final IspaThemeData? dark;

  /// Null follows the system.
  final Brightness? brightness;

  /// The texts of the components, by their key. Null keeps the text of the component.
  /// Keep the function outside `build`: a new one at every build makes every component below build again.
  final IspaTranslate? t;
  final Widget child;

  /// The theme for the components here.
  static IspaThemeData of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<_IspaScope>()?.data ?? _pick(null, null, MediaQuery.maybePlatformBrightnessOf(context));

  /// The texts for the components here.
  static IspaText textsOf(BuildContext context) {
    final translate = context.dependOnInheritedWidgetOfExactType<_IspaScope>()?.t;
    final vietnamese = Localizations.maybeLocaleOf(context)?.languageCode == 'vi';
    return (key, english, [params = const {}]) {
      final own = vietnamese ? ispaTextsVi[key] ?? english : english;
      final text = translate?.call(key, own) ?? own;
      return params.isEmpty
          ? text
          : text.replaceAllMapped(RegExp(r'\{(\w+)\}'), (m) => params.containsKey(m[1]) ? '${params[m[1]]}' : m[0]!);
    };
  }

  /// For what a component measures by its texts, such as the width of a column of figures: the text size of the theme and of the system.
  static TextScaler textScalerOf(BuildContext context) {
    final (system, own) = (MediaQuery.textScalerOf(context), of(context).textScale);
    return own == 1 ? system : _Scaled(system, own);
  }

  /// The language of the app for numbers and dates, as `vi_VN`.
  static String localeOf(BuildContext context) => Localizations.maybeLocaleOf(context)?.toString() ?? 'en_US';

  /// [duration], or nothing when the system asks for less movement.
  static Duration durationOf(BuildContext context, Duration Function(IspaMotion motion) duration) =>
      reducedMotionOf(context) ? Duration.zero : duration(of(context).motion);

  static bool reducedMotionOf(BuildContext context) => MediaQuery.maybeDisableAnimationsOf(context) ?? false;

  static IspaThemeData _pick(IspaThemeData? light, IspaThemeData? dark, Brightness? brightness) =>
      brightness == Brightness.dark ? dark ?? _defaultDark : light ?? _defaultLight;
  static final _defaultLight = IspaThemeData.light();
  static final _defaultDark = IspaThemeData.dark();

  @override
  Widget build(BuildContext context) =>
      _IspaScope(data: _pick(light, dark, brightness ?? MediaQuery.maybePlatformBrightnessOf(context)), t: t, child: child);
}

/// An [InheritedTheme], so that a sheet or a dialog on another route of the navigator looks like the page that opened it.
class _IspaScope extends InheritedTheme {
  const _IspaScope({required this.data, required this.t, required super.child});

  final IspaThemeData data;
  final IspaTranslate? t;

  @override
  Widget wrap(BuildContext context, Widget child) => _IspaScope(data: data, t: t, child: child);

  @override
  bool updateShouldNotify(_IspaScope old) => old.data != data || old.t != t;
}

class _Scaled extends TextScaler {
  const _Scaled(this._system, this._own);

  final TextScaler _system;
  final double _own;

  @override
  double scale(double fontSize) => _system.scale(fontSize * _own);

  @override
  // The class cannot be made without it.
  // ignore: deprecated_member_use
  double get textScaleFactor => _system.textScaleFactor * _own;

  @override
  bool operator ==(Object other) => other is _Scaled && other._system == _system && other._own == _own;

  @override
  int get hashCode => Object.hash(_system, _own);
}
