{{-- The forms of packages/gate/src/blade-forms.spec.ts. Every request that arrives is written down by the server. --}}
<x-laravel::page title="Send once">
    @foreach (['plain' => false, 'once' => true, 'other' => true, 'timed' => 400] as $name => $sendOnce)
        <x-ispa::form method="post" action="/send" :send-once="$sendOnce" :aria-label="$name">
            <input type="hidden" name="form" value="{{ $name }}">
            <input type="hidden" name="run" value="{{ $run }}">
            <input type="hidden" name="answer" value="{{ $answer }}">
            {{-- A field with the name of a property of the form hides that property. --}}
            <input type="hidden" name="dataset" value="x">
            <x-ispa::input name="title" value="Oven" required :aria-label="$name.' title'" />
            <x-ispa::button native-type="submit" name="do" value="draft">Draft</x-ispa::button>
            <x-ispa::button native-type="submit" name="do" value="publish">Publish</x-ispa::button>
            <x-ispa::button native-type="submit" name="do" value="tab" formtarget="sink">Preview</x-ispa::button>
        </x-ispa::form>
    @endforeach
    <x-ispa::form
        method="post" action="/send" send-once aria-label="fetch" x-data="{ failed: 0 }"
        x-on:submit.prevent="$dispatch('ispa-send-wait', fetch('/send', { method: 'POST', body: new FormData($el, $event.submitter) }).then((answer) => answer.ok || failed++))"
    >
        <input type="hidden" name="form" value="fetch">
        <input type="hidden" name="run" value="{{ $run }}">
        <input type="hidden" name="answer" value="error">
        <x-ispa::button native-type="submit" name="do" value="save">Save</x-ispa::button>
        <output x-text="failed">0</output>
    </x-ispa::form>
    <iframe name="sink" title="Answers" hidden></iframe>
</x-laravel::page>
