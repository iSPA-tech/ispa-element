{{-- A line with the word WRONG in a comment is wrong code; every other line is correct code. --}}
<x-ispa::button id="a" class="b" data-test="x" aria-describedby="h" role="button" title="t" />
<x-ispa::button :variant="$kind" :size="$size" :disabled="! $ready" {{ $attributes }} />
<x-ispa::button wire:click="save" x-on:click="go()" @click="go()" />
<x-ispa::input name="email" :value="old('email')" autocomplete="email" wire:model.live="email" />
<x-ispa::modal id="edit" title="Edit" ok-form="edit-form" x-on:ispa-ok="save()" />
<x-dynamic-component :component="$which" variant="primry" /> {{-- WRONG: a component chosen at run time --}}
<x-ispa::button variant="primry" /> {{-- WRONG --}}
<x-ispa::button type="primary" /> {{-- WRONG --}}
<x-ispa::modal id="a" ok-fom="f" /> {{-- WRONG --}}
<x-ispa::modal id="b" x-on:ispa-saved="go()" /> {{-- WRONG --}}
<x-ispa::modal id="c" :destroy-on-close="true" /> {{-- WRONG --}}
<x-ispa::buton /> {{-- WRONG --}}
<x-ispa::button color="red" /> {{-- WRONG: the name of an old HTML attribute --}}
<x-ispa::modal id="d" size="lg" /> {{-- WRONG: the name of a native attribute --}}
