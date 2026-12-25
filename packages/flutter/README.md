# ispa_element

The components of [iSPA Element](https://element.ispa.tech) as native Flutter widgets: buttons, fields, pickers, sheets, dialogs, tables and toasts, for light and dark themes. The colours, the durations and the names are those of the web packages.

**In development. Not on pub.dev yet.**

The package uses `package:flutter/widgets.dart` only, so it fits in a Material app, a Cupertino app and an app with neither. It needs Flutter 3.44 or later.

## Try it

```yaml
dependencies:
  ispa_element:
    git:
      url: https://github.com/iSPA-tech/ispa-element.git
      path: packages/flutter
```

Every component is on a page of the example app:

```bash
cd packages/flutter/example
flutter run
```

## Use

```dart
import 'package:ispa_element/ispa_element.dart';

IFormItem(
  label: 'E-mail',
  required: true,
  error: message,
  child: IInput(
    placeholder: 'name@example.com',
    keyboardType: TextInputType.emailAddress,
    onChanged: (value) => setState(() => email = value),
  ),
)

IButton(
  variant: IButtonVariant.primary,
  loading: saving, // a spinner, and presses are ignored
  onPressed: save,
  child: const Text('Save'),
)
```

Nothing has to be set up. Three things go around the app when you need them:

```dart
WidgetsApp( // or MaterialApp, or CupertinoApp
  builder: (context, navigator) => IspaTheme(
    light: IspaThemeData.light(primary: const Color(0xFF7C3AED)),
    dark: IspaThemeData.dark(primary: const Color(0xFFA78BFA)),
    t: (key, fallback) => texts[key], // null keeps the English text
    child: IToaster(child: navigator!), // for IToast
  ),
)
```

- **Theme.** The components follow the light or dark setting of the system. Pass `brightness` when the app has a switch of its own. From a primary colour the package makes the text on it, the text in it and its soft fill, each readable on the theme.
- **Texts.** Every text that a component brings has a key, such as `ispa.input.clear`, listed in the [contracts](../contracts/components). Numbers and dates follow the locale of the app.
- **Movement.** `IspaMotion.expressive` has longer movements and a selection that springs. Nothing moves when the system asks for less motion.

## Dialogs, sheets and messages

```dart
final sure = await IModal.confirm(
  context,
  title: 'Delete this order?',
  content: 'It cannot be brought back.',
  okText: 'Delete',
  danger: true,
  onOk: deleteOrder, // the dialog waits for it
);

await IDrawer.show(context, title: 'Filters', child: const Filters());

IToast.of(context).success('Saved');
```

## Made for fingers

- The five sizes `xs`, `sm`, `base`, `md` and `lg` are 28, 36, 48, 52 and 56 high. A control that is drawn smaller than 48 still takes a tap in an area of 48 by 48, except small buttons inside another control, such as the cross of a tag.
- Heights are minimums. With large text a control grows and does not cut its text.
- Selects, dates and times open a sheet from the bottom. A tooltip opens on a long press.
- `ITable` shows its rows as cards below a width of 600. Pass `layout: ITableLayout.table` to keep the columns and scroll sideways.

## Components

| Group | Widgets |
|---|---|
| Actions | `IButton`, `ICopyButton`, `IToggleButton`, `ISegmented`, `IActionBar` |
| Fields | `IFormItem`, `IInput`, `ITextarea`, `IInputNumber`, `ISelect`, `IEditableText`, `ICheckbox`, `ICheckboxGroup`, `IRadio`, `IRadioGroup`, `ISwitch`, `ISlider`, `IRate`, `IChipGroup` |
| Dates and times | `IDatePicker`, `IRangePicker`, `ITimePicker`, `ITimeRangePicker` |
| Dialogs and messages | `IModal`, `IDrawer`, `IPopover`, `ITooltip`, `IPopconfirm`, `ILightbox`, `IToast`, `IAlert`, `IAttentionStrip`, `IResult` |
| Data | `ITable`, `ITree`, `IDescriptions`, `IPagination`, `ITimeline`, `ISteps`, `IQrCode` |
| Figures | `IStatistic`, `IStatTile`, `IStatStrip`, `ICount`, `ICountdown`, `IUsageMeter`, `IRatingSummary`, `IProgress` |
| Display | `IBadge`, `IBadgeCount`, `ITag`, `IAvatar`, `IAvatarGroup`, `ICard`, `IDivider`, `IEmpty`, `ISkeleton`, `ISpin`, `IReadMore` |
| Navigation | `ITabs`, `ICollapse`, `IBreadcrumb` |

`IIcon` draws one of the `IspaIcons`, and any other widget can stand where a component takes an icon.

## What differs from the web

- Form controls are controlled, like those of Flutter: give a `value` and an `onChanged`. Without `onChanged` a control is disabled. Text fields take a `TextEditingController`.
- `ITable` has no expandable rows, and it sorts only in the table layout. A page of a table draws all its rows, so long data belongs in pages.
- `ISelect` has no free tags. Dates and times are chosen and not typed.
- `IReadMore` takes a `String`.

## License

MIT
