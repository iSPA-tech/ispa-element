# @ispa-tech/element-react-native

The components of [iSPA Element](https://element.ispa.tech) for React Native: buttons, fields, pickers, sheets, dialogs, tables and toasts, for light and dark themes. The names of the components and their props are those of `@ispa-tech/element-react`; the colours and the durations come from the same tokens.

The components are plain React Native views with `StyleSheet` styles. They need no Tailwind engine, no Reanimated and no gesture library, and they work in Expo Go.

The [guide](https://element.ispa.tech/getting-started/react-native) covers the setup in more detail, and the page of each component shows a picture and the code of an example.

| Peer | Version |
|---|---|
| `react` | 19 |
| `react-native` | 0.81 or later |
| `react-native-svg` | 15 or later |
| `react-native-safe-area-context` | 5 or later |

## Install

```bash
npx expo install react-native-svg react-native-safe-area-context
npm install @ispa-tech/element-react-native
```

In an app without Expo, install the two peers with `npm install` and run `pod install`.

Jest leaves the packages of `node_modules` as they are, and this one is made of ES modules. Name it beside React Native in the Jest configuration:

```js
transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native|@ispa-tech)/)'],
```

The [example app](https://github.com/iSPA-tech/ispa-element/tree/main/packages/react-native/example), an Expo project of its own, shows every component:

```bash
pnpm install                          # in the root of a clone of the repository
cd packages/react-native/example
npm install
npx expo start
```

## Not here yet

The Flutter package has a few parts that this one does not have yet: `IList` and `IListItem`, a card that can be pressed, a segmented control over the full width with icons, a function that opens the date and time pickers from any button, and a sheet that closes when its list is dragged down from the top.

## Use

```tsx
import { IButton, IFormItem, IInput } from '@ispa-tech/element-react-native'

<IFormItem label="E-mail" required error={message}>
  <IInput value={email} onChange={setEmail} placeholder="name@example.com" keyboardType="email-address" />
</IFormItem>

<IButton variant="primary" loading={saving} onPress={save}>
  Save
</IButton>
```

Nothing has to be set up. Put these around the app when you need them:

```tsx
import { IspaProvider, IToaster } from '@ispa-tech/element-react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

const theme = { primary: '#7c3aed' } // outside the component, or in a useMemo

export function App() {
  return (
    <SafeAreaProvider>
      <IspaProvider theme={theme} locale="vi-VN">
        <Screens />
        <IToaster insets={{ bottom: 60 }} /> {/* for toast, above a tab bar of 60 */}
      </IspaProvider>
    </SafeAreaProvider>
  )
}
```

- **Theme.** The components follow the light or dark setting of the system. Pass `colorScheme` when the app has a switch of its own. From a primary colour the package makes the text on it, the text in it and its soft fill, each readable on the theme.
- **Texts.** The components speak Vietnamese when `locale` is Vietnamese and English otherwise. Numbers and dates follow `locale`, or the language of the device. For another language, or another wording, every text has a key, such as `ispa.input.clear`, listed in the [contracts](../contracts/components): pass `t={(key, fallback) => texts[key] ?? fallback}`, with the function outside the component.
- **Speed.** A button, a field or another control that takes plain values is not drawn again while it is given the same. A handler written in place is a new one at every render, so keep it in a `useCallback`, or let the React Compiler do that. In an `ITable` and an `ITree` a press draws again only the rows that it changes. Keep the `columns` and the `renderTitle` outside the component too: a new one draws every row. A changed record or node shows when it is a new object.
- **Movement.** `theme={{ expressive: true }}` has longer movements and a selection that springs. Nothing moves when the system asks for less motion.

## Dialogs, sheets and messages

```tsx
import { IButton, IDrawer, IModal, toast } from '@ispa-tech/element-react-native'

<IModal open={asking} title="Delete this order?" okText="Delete" onOk={deleteOrder} onClose={() => setAsking(false)}>
  It cannot be brought back.
</IModal>

<IDrawer open={filtering} title="Filters" onClose={() => setFiltering(false)}>
  <Filters />
</IDrawer>

toast.success('Saved')
```

The app opens and closes a dialog with `open`. While the promise of `onOk` runs, the OK button is busy. `toast` can be called from anywhere and needs one `IToaster` in the app. Toasts also show over an open dialog or sheet.

## Made for fingers

- The five sizes `xs`, `sm`, `base`, `md` and `lg` are 28, 36, 48, 52 and 56 high. A control that is drawn smaller than 48 still takes a tap in an area of 48 by 48, except small buttons inside another control, such as the cross of a tag.
- Heights are minimums. With large text a control grows and does not cut its text.
- Selects, dates and times open a sheet from the bottom, and so does `IDrawer` unless it has another `placement`. A tooltip opens on a long press.
- `ITable` shows its rows as cards below a width of 600. Pass `layout="table"` to keep the columns and scroll sideways.

## Components

| Group | Components |
|---|---|
| Actions | `IButton`, `ICopyButton`, `IToggleButton`, `ISegmented`, `IActionBar` |
| Fields | `IFormItem`, `IInput`, `ITextarea`, `IInputNumber`, `ISelect`, `IEditableText`, `ICheckbox`, `ICheckboxGroup`, `IRadio`, `IRadioGroup`, `ISwitch`, `ISlider`, `IRate`, `IChipGroup` |
| Dates and times | `IDatePicker`, `IRangePicker`, `ITimePicker`, `ITimeRangePicker` |
| Dialogs and messages | `IModal`, `IDrawer`, `IPopover`, `ITooltip`, `IPopconfirm`, `ILightbox`, `toast` with `IToaster`, `IAlert`, `IAttentionStrip`, `IResult` |
| Data | `ITable`, `ITree`, `IDescriptions`, `IPagination`, `ITimeline`, `ISteps`, `IQrCode` |
| Figures | `IStatistic`, `IStatTile`, `IStatStrip`, `ICount`, `ICountdown`, `IUsageMeter`, `IRatingSummary`, `IProgress` |
| Display | `IBadge`, `IBadgeCount`, `ITag`, `IAvatar`, `IAvatarGroup`, `ICard`, `IDivider`, `IEmpty`, `ISkeleton`, `ISpin`, `IReadMore` |
| Navigation | `ITabs`, `ICollapse`, `IBreadcrumb` |

`IIcon` draws one of the `icons`, and any other element can stand where a component takes an icon.

## What differs from `@ispa-tech/element-react`

- A press is `onPress`, and there is `style` instead of `className`. `value`, `defaultValue` and `onChange` work as in the React package, with the value first.
- React Native has no clipboard of its own. `ICopyButton` takes an `onCopy` that writes the text, for example with `expo-clipboard`.
- `IPopover`, `ITooltip` and `IPopconfirm` take one element as their child.
- `ITable` has no expandable rows, only its first column can stay in place, and it sorts only in the table layout. A page of a table draws all its rows, so long data belongs in pages or in a table that `scrolls`.
- `ITable` and `ITree` are as high as their rows. With `scrolls` the rows scroll by themselves, under the header of a table, and only those near the ones in sight are drawn. Such a table or tree fills a parent with a height of its own, such as a screen with `flex: 1`. As with every `FlatList`, that parent is not a `ScrollView` that goes up and down.

  ```tsx
  <View style={{ flex: 1 }}>
    <ITable scrolls pagination={false} dataSource={orders} columns={columns} rowKey="id" /> {/* all records without pages */}
  </View>
  ```
- `ISelect` has no free tags. Dates and times are chosen and not typed.
- `IActionBar` stands where the app puts it.
- `ISlider` takes a `format` for the value over its handle, which a screen reader reads too, such as ``(value) => `${value} km` ``.

## License

MIT
