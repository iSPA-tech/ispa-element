# Forms in Laravel: send once, many forms on a page, a form in a table row

The examples come from a small application in this package that the tests run: `tests/Laravel/ReviewController.php`, `tests/Laravel/routes.php` and `tests/Laravel/views/reviews.blade.php`. To see it in a browser, run this from the repository root and open `http://127.0.0.1:8010/reviews`:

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
