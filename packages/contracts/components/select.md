---
id: select
status: beta
summary: Field that chooses one or several options from a list, with search, tags, option groups and long lists.
anatomy: [root, selector, tag, tag-remove, tag-rest, value, value-text, placeholder, input, suffix, loading, clear, arrow, list, rows, group, option, empty]
api:
  props:
    modelValue: { type: string | number | boolean | object | array }
    options: { type: array, default: null }
    fieldNames: { type: object, default: {} }
    mode: { type: string, default: '', values: ['', multiple, tags] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    allowClear: { type: boolean, default: false }
    showSearch: { type: boolean, default: false }
    filterOption: { type: boolean | function, default: true }
    optionFilterProp: { type: string, default: value }
    optionsFor: { type: string, default: null }
    loading: { type: boolean, default: false }
    notFoundContent: { type: string, default: '' }
    maxTagCount: { type: number, default: null }
    labelInValue: { type: boolean, default: false }
    tokenSeparators: { type: array, default: [] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [default, option, tagRender, notFoundContent]
  events: [update:modelValue, change, search, select, deselect, clear, dropdownVisibleChange, focus, blur]
states: [closed, open, hover, focus, disabled, loading, error, warning]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: 'open the list; move to the next or previous enabled option', wraps: true }
  - { keys: [Enter], action: 'open the list; choose the active option. Enter never submits the form around the field' }
  - { keys: [Space], action: 'open the list, when the field cannot be typed in' }
  - { keys: [Escape], action: 'close the list, drop the typed text and keep the value' }
  - { keys: [Tab], action: 'close the list and move on; in tags mode the typed text becomes a tag' }
  - { keys: [Home, End, PageUp, PageDown], action: jump in the list }
  - { keys: [Backspace], action: 'multiple and tags: remove the last chosen value when no text is typed' }
  - { keys: [Backspace, Delete], action: 'one value with allowClear: clear it while the list is closed' }
  - { keys: [a letter], action: 'without search: jump to the option that starts with the typed letters' }
aria:
  role: combobox
  item_role: option
  attributes: [aria-expanded, aria-controls, aria-activedescendant, aria-haspopup, aria-autocomplete, aria-describedby, aria-busy, aria-invalid, aria-selected, aria-disabled, aria-multiselectable, aria-setsize, aria-posinset, aria-label]
motion:
  - part: list
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
  - part: arrow
    property: [transform]
    duration: fast
    curve: standard
    reduced: turns at once
footprint: { width: fluid, min_width: '120px; full width inside a form item (no minimum there)', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags' }
strings:
  ispa.select.empty: No data
  ispa.select.clear: Clear
  ispa.select.remove: Remove
depends_on: [select-option, select-opt-group]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Select

Chooses from a list. `v-model` holds the chosen value; an array in `multiple` and `tags` mode.

## Options

- `options`: values, `{ label, value, disabled }`, or groups `{ label, options: [...] }`. `fieldNames` renames
  those fields (`{ label: 'name', value: 'id', options: 'children', groupLabel: 'title' }`).
- Or put `i-select-option` elements in the slot, inside `i-select-opt-group` or not. The select reads them and
  draws the rows itself, so `v-for` and `v-if` work as on any element.
- An option object may also carry `description` (a second line) and `avatar` (an image URL, or `''` for the
  initials of the label). See "Avatar and second line" below.
- The values must be unique: the select finds an option by its value.
- When the page passes a new list while the select is open, the active option stays active as long as it is still in the
  list. After new typed text the first match becomes active.
- The `option` slot draws a row from the option's fields. The chosen value shows the option's own content or
  label.

## Avatar and second line

An option with `description` or `avatar` is drawn as a two-line row, 48px tall: a 24px round picture (initials from the
first two words of the label when `avatar` is `''`), the label, and the description muted under it. All rows of the
list share that height, so a long list still draws only the rows near the scroll position. In the field, the chosen
value shows the label only; in `multiple` and `tags` mode a tag also shows a 16px avatar. The `option` slot, when
given, draws the whole row as before.

The option is named by its two lines, the label and then the description, so `aria-activedescendant` reads both; the
picture is decorative. The default filter also matches the label and the description of such an option,
so typing a username finds the person. For the admin people picker: label is the person's name, description the
username. The Blade `select` takes the same keys in its searchable and multiple form; the native `<select>` it draws
without `show-search`, `multiple` or `mode="tags"` shows the label only.

## Search

`showSearch` lets the person type in the field. The list is filtered by `optionFilterProp` (the option's
`value` by default; `label` is the usual choice, and `children` is the text of an
`i-select-option`). `filterOption` takes a function `(input, option)` for another rule, or `false` to do no
filtering: the page then answers the `search` event with new options, for a search on the server. Choosing an option or
closing the list empties the typed text without a `search` event, so the page resets its options on
`dropdownVisibleChange` when it needs the full list again. The chosen value keeps the label of its option when the next answer is without it.

### A search on a server

```vue
<script setup>
const answer = ref({ query: '', people: [] })
let latest = 0
async function search(query) {
  const request = ++latest
  loading.value = true
  try {
    const people = await api.people(query)
    if (request === latest) answer.value = { query, people }
  } catch {
    // The person has to hear of it, and nothing old may look like a result.
    if (request === latest) answer.value = { query, people: [] }
  } finally {
    if (request === latest) loading.value = false
  }
}
</script>

<i-select show-search :filter-option="false" :options="answer.people" :options-for="answer.query" :loading="loading" @search="search" />
```

`optionsFor` is the text that `options` answer. Keep the two in one value, so that they change together. While the person has typed another text, the
options stay visible but are disabled: Enter, the arrows and a click do not take a result of the older search for one of the new, and Enter does not send
the form. When `optionsFor` names the typed text, the first option is active: after an answer, also when it is the array that was there before, and at once when a
typing error is corrected. Spaces around the text do not count.

- An answer that comes too late, a delay before the request and a request that was cancelled need nothing more: the options are for another text.
- After a request that failed, set an empty list for the text, and say in `notFoundContent` that it failed. With the old list and the old text the
  options stay disabled until the next answer.
- A page that does not search below a number of characters sets an empty list for such a text too, and says in `notFoundContent` how many it needs.
  Otherwise the person sees only disabled rows.
- A `filterOption` function gets the text without the spaces around it, and the option as the page gave it.
- After a choice, and when the list closes, the field is empty again without a search. The options of the last search can be chosen then, and so can those for `''`.
- Values that are chosen already are not touched, and in `tags` mode the text itself, or the listed option of that very name, can be added at any time.

Without `optionsFor`, the select goes by what it sees. After new typed text no option is active until the page passes a new `options` array, so Enter
chooses nothing, except in `tags` mode the text itself; and while `loading` is true and the options are the same as before, they are disabled too. That does not cover a page that builds a new
`options` array on every render and sets no `loading` while it waits to send the request, a late answer, or a failed request. Pass `optionsFor` there. The
same goes for a page that builds the array in its template, as with `:options="rows.map(…)"`: each redraw makes a new array of the old rows, which looks
like an answer.
With `filterOption` true or a function the select filters by itself and none of this applies.

### Options of a server in Blade

`remote` is the address that gives the options. The combobox asks it for the first options when the list opens and for the typed text after that. The page writes no
script, and the form posts the id.

```blade
<x-ispa::select name="student_id" placeholder="Name or email" allow-clear
    :remote="route('students.options')" :remote-map="['value' => 'id', 'label' => 'name', 'description' => 'email']"
    :value="$enrolment->student_id"
    :options="fn (array $ids) => Student::whereKey($ids)->get(['id as value', 'name as label'])" />
```

```php
Route::get('students/options', function (Request $request) {
    Gate::authorize('viewAny', Student::class);
    $text = $request->validate(['q' => 'nullable|string|max:80'])['q'] ?? '';

    return Student::where('name', 'like', '%'.addcslashes($text, '%_\\').'%')->orderBy('name')->orderBy('id')->simplePaginate(20, ['id', 'name', 'email']);
})->middleware(['auth', 'throttle:120,1'])->name('students.options');
```

- **The first value.** `options` as a function gets the chosen values and gives their options: those of the record, or those of the last request when the form comes back with
  errors. It is not called when nothing is chosen. The values of the last request come from the browser, so give the function the same limits as the route. A value without an option shows as itself.
- **The request** is a `GET` with the typed text in `q`, or in the parameter of `remote-param`, beside the parameters that the address has already. It says `Accept: application/json`,
  so Laravel answers with a status and not with a redirect to the login page. The browser sends its cookies to the same origin.
- **The answer** is a list, or an object with the list in `data`, as a paginator or an API resource writes it. An item has `value` and `label`, and may have `description` and `disabled`.
  `remote-map` names other keys, with dots for nested ones; `items` and `next` name the list and the address of the next page. A second line shows when the map has `description`.
- **More pages.** With `next_page_url` or `links.next` the next page is added when the person comes to the end of the list. Only the parameters of that address are used, so it may lack the text
  and be written by an application behind a proxy. Order the query by something unique, such as the id at the end.
- `debounce` is 300 ms without a key; `min-length` asks for that many characters first and says so. While a new text is asked for, the older options are faint and cannot be taken. An older answer
  that comes last is dropped, also when the server went on after the request was cancelled.
- A request that failed says so in the list; Enter or a press on the line tries again. Texts: `element.select.loading`, `error` and `short` of the language files.
- All names are written as text, never as HTML.
- For an address that depends on another field, bind `x-bind:data-remote` on the select. The chosen value stays: clear it with `x-model` when it does not fit any more.
- Who may see the options, and how many requests a person may send, is for the route to say. The route must also check the posted id: a person can post any.
- Not for `mode="tags"`, and not for groups. Without JavaScript the field shows its first value and posts it.

### Text of an input method

A Vietnamese Telex keyboard or a pinyin keyboard can compose a word before it is final. In that time the field shows the text and the select filters its own
options with it, in every web package.

- `search` (`onSearch` in React) does not follow each step. It carries the text when the composition ends, at once, or when the text has stayed the same for
  400 ms in the middle of it. Each text comes once. On Android most keyboards compose every word, also in English: a person who types `heron` and waits gets results.
- After such a pause the answer is listed, and can be chosen with Enter when the composition is over, or with a press.
- What a server found for the text before is not taken with Enter, also when that answer comes during the composition.
- A key that belongs to the input method (Enter, Escape, the arrows) chooses nothing, adds no tag and closes nothing, and a separator ends a tag only when the
  composition is over.
- Letters are compared by what they are and not by how their marks are stored: "Đặng" finds a name whose marks are stored apart, as in a file name of macOS. The text itself is
  passed on as it was typed. `optionsFor` is compared in the same way.
- In Vue and Blade the marks count: `dang` does not find "Đặng". React, HTML, Svelte and Astro find it. A `filterOption` function can decide otherwise.

React: `onSearch` tells what is typed and erased. There is no event for opening and closing, and the clear button and a choice empty the text without
`onSearch`; in Vue the clear button sends `search` with an empty text. A page that wants the full list back after a choice loads it in `onChange`.

Without `showSearch` the field cannot be typed in, and a letter jumps to the option that starts with it.
In Svelte, Astro and HTML the select filters its own options and has no search on a server.

## Several values

`mode="multiple"` shows the chosen values as tags and keeps the list open. `mode="tags"` also takes what the
person types: Enter adds it, and each of `tokenSeparators` ends a tag while typing or pasting.
A person who types a tag and goes on without Enter means the tag. So the typed text becomes one, without the spaces around it, when the focus leaves the
field, when a press beside the field closes the list, and in a submit that leaves the focus in the field, such as `requestSubmit()` (Vue and Blade). A
text that names an option takes that option. A tag that is chosen already stays, and the text goes. The name of a disabled option is dropped, as before:
there is no message for it. Escape drops the text, a press on an option takes the option in its place, and another window that comes to the front changes
nothing. With the press that leaves the field the value changes at once and the tag is drawn when the press has ended, so that no button moves away from
under the pointer. In `multiple` mode the text is only a search and is dropped.

`maxTagCount` shows that many tags and counts the rest. The `tagRender` slot draws a tag
(`{ label, value, closable, onClose }`).

## Nothing to choose

With no option the list shows the string `ispa.select.empty` ("No data"), the `notFoundContent` text, or the
`notFoundContent` slot. `:not-found-content="null"` shows no list at all; the list appears beside the field when options
arrive while the select is open.

## Value shape

`undefined` and `null` mean that nothing is chosen. An empty text means the same, unless an option has the value `''`
("All"): then that option is chosen.

`labelInValue` makes the value `{ value, label }`, so a value that is no longer among the options still shows a
label. `change` carries the value and the option (or the options). Clearing a single
select emits `undefined`.

## Long lists

Above 200 options only the rows near the scroll position are in the document, so typing in a list of thousands
stays quick. The options then carry `aria-setsize` and `aria-posinset`.

## Keyboard and assistive technology

The list is named after the field (Vue, React, Blade): its `aria-label`, else the text of its `<label>`, else the placeholder.

The input is the combobox: `aria-expanded`, `aria-controls` and `aria-activedescendant` point at the list and
its active option, and the focus never leaves the field. The input itself stays empty, so a hidden text (`value-text`) with the labels of
all chosen options describes it (`aria-describedby`, after an id the page gives). The clear button and the tag buttons are
not tab stops: the keyboard clears with Backspace or Delete. The clear button takes the place of the arrow while the
pointer is over the field, and always on a screen without hover.

## In a form

It reports change and blur to the form item through the plugin option `formField`, like `i-input`. The message the form
item shows describes the input, after the chosen labels. In a disabled form the select looks and acts disabled. Inside a
form item it is full width; elsewhere it is as wide as it needs, at least
120px, unless a class on the root sets a width.

The Blade select with `multiple` or `mode="tags"` posts nothing when it is empty, so an `x-ispa::form` that posts also sends
the hidden field `_ispa_fields[]` with its name. After a failed request an absent value then means "emptied" only when that
name is in the old input; when another form of the page was posted, the select keeps the value the page gives. A disabled
select has no marker. A GET form and a `<form>` the page writes itself send nothing extra, and there an absent value keeps
the value of the page. Server code that stores `$request->all()` should leave `_ispa_fields` out.

## Expressive

Under `data-motion="expressive"` the panel fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` it is a frosted surface (`bg-glass`, `backdrop-blur-md`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind. The first eight options also fade in 15ms apart.
