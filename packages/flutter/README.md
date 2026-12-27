# ispa_element

The components of [iSPA Element](https://element.ispa.tech) as native Flutter widgets: buttons, fields, pickers, sheets, dialogs, tables and toasts, for light and dark themes. The colours, the durations and the names are those of the web packages.

The package uses `package:flutter/widgets.dart` only, so it fits in a Material app, a Cupertino app and an app with neither. It needs Flutter 3.44 or later.

The [guide](https://element.ispa.tech/getting-started/flutter) covers the setup in more detail, and the page of each component shows a picture and the code of an example.

## Install

```bash
flutter pub add ispa_element
```

The example app shows every component. In a clone of the [repository](https://github.com/iSPA-tech/ispa-element):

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

Nothing has to be set up. Two widgets go around the app when you need them:

```dart
WidgetsApp( // or MaterialApp, or CupertinoApp
  builder: (context, navigator) => IspaTheme(
    light: IspaThemeData.light(primary: const Color(0xFF7C3AED)),
    dark: IspaThemeData.dark(primary: const Color(0xFFA78BFA)),
    child: IToaster(
      insets: const EdgeInsets.only(bottom: 60), // a tab bar that the messages must not cover
      child: navigator!, // for IToast
    ),
  ),
)
```

- **Theme.** The components follow the light or dark setting of the system. Pass `brightness` when the app has a switch of its own or only one theme. From a primary colour the package makes the text on it, the text in it and its soft fill, each readable on the theme.
- **Texts.** The components speak Vietnamese in an app whose locale is Vietnamese and English in any other, and numbers and dates follow the same locale. For another language, or another wording, every text has a key, such as `ispa.input.clear`, listed in the [contracts](../contracts/components): pass `t: (key, fallback) => texts[key]`, where null keeps the text of the component. Keep that function outside `build`, as a method or a top-level function, because a new one at every build makes every component build again.
- **Movement.** `IspaMotion.expressive` has longer movements and a selection that springs. Nothing moves when the system asks for less motion.

## Forms

With a `validator` a form item is a field of the `Form` around it, whatever the control inside is. The message shows after `validate()` and leaves as soon as the value is right:

```dart
Form(
  key: form,
  child: IFormItem(
    label: 'Kind',
    required: true,
    validator: () => kind == null ? 'Choose a kind' : null,
    child: ISelect(options: kinds, value: kind, onChanged: (value) => setState(() => kind = value)),
  ),
)

if (form.currentState!.validate()) save();
```

Give each item a `key` when the form shows other fields after a choice, such as sign-in and sign-up in one form. Without it a message stays at its place in the list and lands under another field.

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

A dialog with a state of its own is an `IModal` in a widget of yours. Open it with `showIspaPanel`, not with `showDialog`:

```dart
final name = await showIspaPanel<String>(
  context,
  side: IspaSide.center,
  builder: (context) => const RenameDialog(), // its build gives the IModal
);
```

## Made for fingers

- The five sizes `xs`, `sm`, `base`, `md` and `lg` are 28, 36, 48, 52 and 56 high. A control that is drawn smaller than 48 still takes a tap in an area of 48 by 48, except small buttons inside another control, such as the cross of a tag.
- Heights are minimums. With large text a control grows and does not cut its text.
- Selects, dates and times open a sheet from the bottom. A tooltip opens on a long press.
- `ITable` shows its rows as cards below a width of 600. Pass `layout: ITableLayout.table` to keep the columns and scroll sideways.
- `ITable` and `ITree` are as high as their rows and stand in the scrolling page around them. For long data set `scrolls: true`: the rows then scroll by themselves, under the header of a table, and only those in sight are built. Such a table or tree takes the height of its parent, so give it an `Expanded` or a `SizedBox`:

  ```dart
  Expanded(
    child: ITable<Order>(scrolls: true, pageSize: 0, data: orders, columns: columns), // 0 is all records without pages
  )
  ```
- `ITable`, `IDescriptions`, `ISteps`, `IStatStrip`, `IAttentionStrip`, `IPagination`, `IReadMore`, the cards of an `IRadioGroup` and an `IFormItem` with `horizontal` lay themselves out by the width they get. Flutter cannot tell the natural size of such a widget, so they cannot stand inside an `IntrinsicWidth` or `IntrinsicHeight`, which an `AlertDialog` and a `MenuAnchor` of Material use too. The same goes for an `ITree` with `scrolls` and an `ISegmented` with `block`. In an `IModal` they can. Every other component stands in both.

## Components

| Group | Widgets |
|---|---|
| Actions | `IButton`, `ICopyButton`, `IToggleButton`, `ISegmented`, `IActionBar` |
| Fields | `IFormItem`, `IInput`, `ITextarea`, `IInputNumber`, `ISelect`, `IEditableText`, `ICheckbox`, `ICheckboxGroup`, `IRadio`, `IRadioGroup`, `ISwitch`, `ISlider`, `IRate`, `IChipGroup` |
| Dates and times | `IDatePicker`, `IRangePicker`, `ITimePicker`, `ITimeRangePicker`, `showIspaDatePicker`, `showIspaTimePicker` |
| Dialogs and messages | `IModal`, `IDrawer`, `IPopover`, `ITooltip`, `IPopconfirm`, `ILightbox`, `IToast`, `IAlert`, `IAttentionStrip`, `IResult` |
| Data | `IList`, `IListItem`, `ITable`, `ITree`, `IDescriptions`, `IPagination`, `ITimeline`, `ISteps`, `IQrCode` |
| Figures | `IStatistic`, `IStatTile`, `IStatStrip`, `ICount`, `ICountdown`, `IUsageMeter`, `IRatingSummary`, `IProgress` |
| Display | `IBadge`, `IBadgeCount`, `ITag`, `IAvatar`, `IAvatarGroup`, `ICard`, `IDivider`, `IEmpty`, `ISkeleton`, `ISpin`, `IReadMore` |
| Navigation | `ITabs`, `ICollapse`, `IBreadcrumb` |

`IIcon` draws one of the `IspaIcons`, and any other widget can stand where a component takes an icon.

## What differs from the web

- Form controls are controlled, like those of Flutter: give a `value` and an `onChanged`. Without `onChanged` a control is disabled. Text fields take a `TextEditingController`.
- `ITable` has no expandable rows, and it sorts only in the table layout. A page of a table draws all its rows, so long data belongs in pages or in a table that `scrolls`.
- `ISelect` has no free tags. Dates and times are chosen and not typed.
- `IReadMore` takes a `String`.
- `ISlider` takes a `format` for the value over its handle, which a screen reader reads too, such as `(value) => '${value.round()} km'`.

## License

MIT
