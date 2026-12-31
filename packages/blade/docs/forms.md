# Forms in Laravel: send once, many forms on a page, a form in a table row, and what comes up around a form

The examples come from a small application in this package that the tests run: `tests/Laravel/ReviewController.php`, `tests/Laravel/routes.php` and the views `reviews` and `recipes` in `tests/Laravel/views`. To see it in a browser, run this from the repository root and open `http://127.0.0.1:8010/reviews` or `/recipes`:

```bash
pnpm --filter @ispa-tech/element-alpine build
PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8010 packages/blade/tests/Laravel/index.php
```

## Send once

```blade
<x-ispa::form method="post" :action="route('orders.store')" send-once>
```

The first submit goes to the server. The next ones are stopped until the page is replaced, whether they come from a second click, the Enter key, another submit button or `requestSubmit()`. No button is disabled, so the name and value of the button that was pressed are in the request. While the form is held it has the attribute `data-sending`, for a style such as `data-sending:opacity-60`.

- What is not sent does not hold the form: a field that the browser refuses, and a submit that a listener prevents.
- Each form is held by itself.
- Back in the browser, the form can be sent again.
- A button with `formnovalidate`, such as "Save as draft", skips the checks of the browser and nothing else: it is sent once too.
- When the page asks whether to leave it (`beforeunload`) and the person stays, the form can be sent again.
- Without JavaScript the form posts as always.

**When the page stays.** After a download, an answer without content (204) or a press on Stop, the browser does not tell the page that the request is over. Give a time in milliseconds after which the form opens again: `send-once="5000"`. `1` and `0` are no times but on and off, as a flag from a database gives them. A form whose answer goes to a frame of the page (`target`, `formtarget`) opens again when the frame has loaded it, and one that answers in another tab after one second.

**When the page sends the form itself**, it prevents the submit and hands over the promise of its request. The form is held until the promise settles, also when it fails:

```blade
<x-ispa::form method="post" action="/notes" send-once
    x-data="{ failed: false }"
    x-on:submit.prevent="$dispatch('ispa-send-wait', save($el).catch(() => failed = true))">
```

To open the form at any other moment, dispatch `ispa-send-again` on it or on something in it.

**Not covered.** `form.submit()` in a script raises no event, so it is neither stopped nor counted: use `form.requestSubmit()`. A listener that prevents every submit and later calls `form.submit()` therefore has no protection.

**This does not replace a check on the server.** It spares the server most double clicks. A second tab, a reload of the answer, a network that repeats a request, a page without JavaScript and any other client still send a request twice. Where a duplicate does harm (an order, a payment, a message), the server has to refuse it: a unique index, a key that is stored with the first request (idempotency key), or a state that is checked in a transaction.

## A form that a script sends

Most forms need no script: Laravel redirects back, and the form items show the errors. When the page has to stay as it is, as with an upload that runs or a dialog over a long list, the script sends the form and `$ispaErrors` puts the errors of the answer 422 at the form items.

```blade
<x-ispa::form method="post" :action="route('students.store')" novalidate send-once x-data="studentForm" x-on:submit.prevent="$dispatch('ispa-send-wait', send($el))">
    <p role="alert" class="text-danger" x-show="notice" x-text="notice" x-cloak></p>
    <x-ispa::form-item name="name" label="Name"><x-ispa::input name="name" /></x-ispa::form-item>
    <x-ispa::button native-type="submit" variant="primary">Save</x-ispa::button>
</x-ispa::form>
```

```js
Alpine.data('studentForm', () => ({
  notice: '',
  async send(form) {
    this.notice = ''
    const sent = new FormData(form)
    try {
      const answer = await fetch(form.action, { method: 'POST', body: sent, headers: { Accept: 'application/json' } })
      if (answer.status === 422) {
        const { unknown } = this.$ispaErrors((await answer.json()).errors, { sent, form })
        this.notice = Object.values(unknown).flat().join(' ')
      } else if (answer.ok) location.assign((await answer.json()).url)
      else this.notice = answer.status === 419 ? 'This page is too old. Please reload it.' : 'Nothing was saved. Please try again.'
    } catch {
      this.notice = 'The server did not answer. Please try again.'
    }
  },
}))
```

The controller validates as always. `validate()` answers a request that accepts JSON with 422 and `{ message, errors }`. Answer a success with JSON too: a script that follows a redirect gets the HTML of the next page.

- A key is the name of a form item, also a nested one (`rows.0.price`). An error of an entry, `tags.0`, stands at the field `tags`. Several messages of a field stand in one line.
- The focus moves to the first field in error, in the order of the page, after the panel or tab that holds it was opened. The message has `role="alert"` and describes the control.
- A message goes when its field changes. The next call, a reset of the form and `$ispaErrors({})` take all of them away.
- With `sent` a message about a field that was changed meanwhile is not shown, but given back in `stale`. `unknown` has the errors that no form item is named after: show them above the form.
- It works on the form around the element, so forms with the same field names do not mix. A row that a script adds is found when it was made from the markup of `<x-ispa::form-item>`.
- The checks of the browser are something else: a form without `novalidate` is not sent while the browser refuses a field, and `$ispaErrors` does not touch the messages of the browser.
- An error that the server wrote into the page in an earlier request stays at a field that the new answer does not name. Do not send the same form in both ways.

In a module without Alpine around it: `import { showFormErrors } from '@ispa-tech/element-alpine'`, then `showFormErrors(form, errors, sent)`.

## Many forms with the same field names

Laravel keeps the errors of a refused request in a bag, and its input in one flat list. A named bag (`validateWithBag('login')`) keeps the errors of two forms apart, and does nothing for the input: `old('reason')` gives the same text to every form of the page. With thirty rows that each have a field `reason`, every row shows the text and the error of the one that was refused.

Give each form a `form-key`:

```blade
@foreach ($requests as $request)
    <x-ispa::form method="post" :action="route('requests.reject', $request)" :form-key="'reject-'.$request->id" send-once>
        <x-ispa::form-item name="reason" label="Reason">
            <x-ispa::input name="reason" :value="$request->reason" />
        </x-ispa::form-item>
        <x-ispa::button native-type="submit">Reject</x-ispa::button>
    </x-ispa::form>
@endforeach
```

The controller stays as it is:

```php
public function reject(Request $request, int $id): RedirectResponse
{
    $request->validate(['reason' => ['required', 'min:10']]);

    return back()->with('status', "Request {$id} was rejected.");
}
```

The form posts its key in a hidden field, `_ispa_form`. Laravel flashes it with the rest of the input, so the next page knows which form was refused. Only that one shows its errors, its error summary and what was typed. The others show the values that the page gives them, also an emptied group of checkboxes. The names of the fields do not change, and the ids of the messages differ from form to form.

- The key has to be different for each form of the page and the same after the redirect. The id of the record is a good one, a random text is not.
- **Redirect with all of the input.** `validate()`, a `FormRequest` and `validateWithBag()` do. For errors of your own write `back()->withInput()->withErrors([...])`. Without the key in the input nobody knows which form it was, and no form with a key shows the errors. So a selection has to name it: `withInput($request->only('reason', '_ispa_form'))`, `$request->flashOnly(['reason', '_ispa_form'])`. A form with a key also ignores input that a redirect sets to prefill it, unless that has the key: `withInput(['reason' => '...', '_ispa_form' => 'reject-12'])`.
- A GET form posts no key and ignores `form-key`.
- Once a form with a key was refused, a form without a key on the same page shows neither its input nor its errors.
- **The fields have to stand inside the tag `<x-ispa::form>` in the same view**, or in a component or an include that is used there. These do not know the key:
  - fields that belong to a form by the attribute `form="id"` and stand outside it;
  - fields that are rendered on their own, such as a fragment for an Ajax refresh;
  - fields in the slot of a component of your own that hands its slot on to `<x-ispa::form>`: Blade renders them before the form is there. After a refused request they show neither the error nor the old input. Write the fields in the view of that component, or use `<x-ispa::form>` in the page itself.
- A prop `form-key` or `error-bag` of your own components means nothing to the fields. Only the one of `<x-ispa::form>` counts.
- `old()` and `$errors` that the page itself reads are Laravel's own and know nothing of the key.
- With `error-bag="name"` the form reads the bag of that name, for `validateWithBag('name')`. It works with `form-key` and without it.
- The hidden field is in `$request->all()`, as `_token` is. Save what `validate()` returns, not `all()`.

What belongs to the form and stands around it, such as its dialog, can ask too:

```blade
<x-ispa::modal
    :id="'dialog-'.$request->id"
    title="Reject"
    :open="\IspaTech\Element\Blade\Support::refused('reject-'.$request->id)"
    :opener="'open-'.$request->id"
    :ok-form="'form-'.$request->id"
>
```

`opener` is the id of the button that opens the dialog. After a reload with the dialog open nobody has pressed it, and without the name the focus has nowhere to go when the dialog closes.

## Components in a table cell

```blade
<x-ispa::table :columns="$columns" :data-source="$requests" row-key="id">
    @ispaCell('status')
        <x-ispa::badge :variant="$record->tone">{{ $value }}</x-ispa::badge>
    @endIspaCell

    @ispaCell('actions')
        <x-ispa::button size="sm" :href="route('requests.edit', $record)">Edit</x-ispa::button>
    @endIspaCell
</x-ispa::table>
```

`@ispaCell` takes the key of the column (its `key`, else its `dataIndex`, a path joined with dots). What is in it is drawn for every row, with `$record`, `$value` (the field of the column) and `$index`, and with the variables of the page. It is ordinary Blade: `{{ }}` escapes and `{!! !!}` does not. A column without an `@ispaCell` shows its value as escaped text. A variable that is set inside a cell is gone after it.

- Write it directly inside the tag `<x-ispa::table>`. Anywhere else, also inside another component in that tag or in `<x-dynamic-component>`, it is an error that says so.
- A key that no column has draws nothing, so a column can be left out for some people while its cell stays in the view.
- Put a space or a tag before `@endIspaCell`: Blade does not read a directive that follows a letter.
- The content becomes a function. `@php use App\Models\Booking; @endphp` is therefore a syntax error in it: write the `use` at the top of the view.
- A cell is drawn while the table is, so a component that takes `size` from the one around it with `@aware` takes that of the table: the `radio-button` children of a `radio-group`, for example. Give those the `size` themselves.
- A page that Laravel has compiled keeps the code of its cells. Run `php artisan view:clear` after an update of the package, as a deployment does.

For a cell in a file of its own, include it (`@include('requests.actions')` sees the same variables), or give the `cells` prop a function that returns a view: `fn ($record) => view('requests.actions', ['request' => $record])`.

## Reset and "clear the filters"

`<button type="reset">` puts every control back to the value it started with: the one of the server, or the one that the page gave with `x-model`. A `reset` handler of the page goes first, and what it writes stays:

```blade
<form x-data="{ due: '2026-01-15', state: 'open' }" x-on:reset="due = ''; state = ''">
```

The control sees such a write only when the value changes by it. If the person has emptied `due` before, `due = ''` changes nothing, and the reset brings the first value back. So a button that clears the filters whatever they hold is no reset: `<x-ispa::button x-on:click="due = ''; state = ''">`.

## Back, reload and autofill

After Back, and in Firefox after a reload, the browser puts what was typed into the fields again and sends no event. A component without `x-model` takes it over: the count, the track of a slider and the mark of a chip fit the field. With `x-model` the value of the page is written back into the field.

A switch, a select, a picker, a cascader, a tree and an order list post through a hidden input. They start with the value that the server gave, and show that one. To keep a choice over Back, store it on the server or in the address, as a filter does.

An error that the server wrote beside a field stays there until the next request, also when the browser puts a corrected text back.

## Limits of a number that the server has to report

`<x-ispa::input-number :min="1" :max="12">` corrects what was typed when the field is left: 40 becomes 12, and the server never sees 40. When the person should read why 40 is refused, leave `min` and `max` out, say the limits in the `extra` line of the form item, and let the server validate.

## The error of another name

A field reads the error of its own name. Laravel can give an error under a name that no field posts: a rule for the whole booking says `boat`, and the control posts `boat_id`. The simplest way is on the server: put the error under the name that is posted, as in `ValidationException::withMessages(['boat_id' => '...'])` or `$validator->errors()->add('boat_id', '...')`.

Where that name has to stay, give it to the form item, which then shows the message and brings it into the error summary. The control has another name and does not know of the error, so tie the two by hand: `status` marks the control, `aria-describedby` names the message, and the slot `help` holds the message under an id of your own:

```blade
<x-ispa::form-item name="boat" label="Boat">
    <x-ispa::input name="boat_id" :status="$errors->has('boat') ? 'error' : ''" :aria-describedby="$errors->has('boat') ? 'boat-error' : null" />
    @error('boat')
        <x-slot:help><span id="boat-error">{{ $message }}</span></x-slot:help>
    @enderror
</x-ispa::form-item>
```

- `$errors` knows nothing of a `form-key`. In a form that has one, ask first, in all three places: `Support::refused('book-12') && $errors->has('boat')`.
- `Support::errorId()` gives the ids that the components use between themselves. Do not build on it.

## A switch that saves at once

Bind the switch with `x-model`, and send in `change`. The page keeps two values: what the switch shows and what is stored. One request goes out at a time. Whoever presses again meanwhile gets the last state saved, and after a refusal the switch goes back to what is stored:

```blade
<div
    x-data="{
        isShared: @js($list->shared),
        stored: @js($list->shared),
        saving: false,
        failed: false,
        async save() {
            if (this.saving) return
            this.saving = true
            this.failed = false
            while (this.isShared !== this.stored) {
                const wanted = this.isShared
                const answer = await fetch('/lists/{{ $list->id }}/shared', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': '{{ csrf_token() }}' },
                    body: JSON.stringify({ shared: wanted }),
                }).catch(() => null)
                if (answer?.ok) {
                    this.stored = wanted
                } else {
                    this.isShared = this.stored
                    this.failed = true
                }
            }
            this.saving = false
        },
    }"
>
    <x-ispa::switch title="Shared with the team" x-model="isShared" x-on:change="isShared = $event.detail; save()" />
    <p role="status" x-text="failed ? 'This was not saved. The switch shows what is stored.' : ''"></p>
</div>
```

- `change` comes a moment before `x-model` has the value, so take it from `$event.detail`.
- The name in the page (`isShared`) must not be `value`, which is the name inside the switch.
- Do not set `loading` or `disabled` while it saves: the switch would lose the next press.
- `title` names the switch. Without it give an `aria-label`.

## A message after a redirect

```blade
@if (session('status'))
    <x-ispa::alert variant="success" dismissible>{{ session('status') }}</x-ispa::alert>
@endif
```

This is for `->with('status', 'Saved.')`. An alert that comes with the page stays until it is dismissed, but most screen readers do not read it out by themselves. The toast of the layout in the [README](../README.md#set-up-the-layout) is read out and goes away after a while. Use one of the two for a message, not both.

## A date that cannot be read

Text that is no date, or a day that is not allowed, stays in the date picker with the reason under it, and the form is not sent. So the server never sees such a text, and its own message for it does not show. The rule on the server is needed all the same: without JavaScript the field posts what was typed. When the server should get exactly what the person wrote, use `<x-ispa::input>`.

## Cancel while the form is on its way

With `$event.detail.wait(promise)` the dialog cannot be closed until the answer is there. A dialog that sends a form with `ok-form` can: Cancel and Escape close it, the request goes on, and the page that answers replaces this one all the same. Cancel does not undo what the server has received. To keep the dialog open until then, use `send-once` and look for its mark:

```blade
<x-ispa::modal id="rename" title="Rename the list" ok-form="rename-form" x-on:ispa-cancel="if (document.getElementById('rename-form').hasAttribute('data-sending')) $event.preventDefault()">
    <x-ispa::form id="rename-form" method="post" action="/lists/7/name" layout="vertical" send-once>
        <x-ispa::form-item name="name" label="Name">
            <x-ispa::input name="name" />
        </x-ispa::form-item>
    </x-ispa::form>
</x-ispa::modal>
```

A drawer raises `ispa-close` in the place of `ispa-cancel`.

## A choice from many records

`<x-ispa::select name="boat_id" show-search :options="$boats" />` posts the id and filters in the browser. All the options are in the page, so it suits lists of some hundred. Blade has no field that asks the server while the person types and posts an id: `auto-complete` posts the text, and its suggestions come with the page. For a list that is too long for the page, search on a page of its own, with a GET form and a table, and put the button that chooses into the row.
