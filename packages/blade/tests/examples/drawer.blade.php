<x-ispa::button x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'edit' })">Edit post</x-ispa::button>

<x-ispa::drawer id="edit" title="Edit post" :width="480">
    <p>The page behind waits.</p>
</x-ispa::drawer>
