@php
    use IspaTech\Element\Blade\Support;

    $columns = [
        ['key' => 'title', 'dataIndex' => 'title', 'title' => 'Request'],
        ['key' => 'reject', 'title' => 'Reject'],
        ['key' => 'details', 'title' => 'Details'],
    ];
@endphp
<x-laravel::page title="Reviews">
    @if (session('status'))
        <x-ispa::alert variant="success">{{ session('status') }}</x-ispa::alert>
    @endif

    <x-ispa::table :columns="$columns" :data-source="$requests" row-key="id" :pagination="false">
        @ispaCell('reject')
            <x-ispa::form
                method="post"
                :action="url('reviews/'.$record['id'])"
                :form-key="'reject-'.$record['id']"
                :aria-label="'Reject '.$record['title']"
                layout="vertical"
                error-summary
                send-once
            >
                <x-ispa::form-item name="reason" label="Reason">
                    <x-ispa::input name="reason" :value="$record['reason']" />
                </x-ispa::form-item>
                <x-ispa::form-item name="notify" label="Tell">
                    <x-ispa::checkbox-group name="notify" :model-value="$record['notify']" :options="['owner', 'team']" />
                </x-ispa::form-item>
                <x-ispa::button native-type="submit">Reject</x-ispa::button>
            </x-ispa::form>
        @endIspaCell

        {{-- The same in a dialog: it is open again after a refused request, and the focus goes back to the button of its row. --}}
        @ispaCell('details')
            <x-ispa::button :id="'open-'.$record['id']" x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'dialog-{{ $record['id'] }}' })">Reject in a dialog</x-ispa::button>
            <x-ispa::modal
                :id="'dialog-'.$record['id']"
                :title="'Reject '.$record['title']"
                :open="Support::refused('dialog-'.$record['id'])"
                :opener="'open-'.$record['id']"
                :ok-form="'form-'.$record['id']"
            >
                <x-ispa::form :id="'form-'.$record['id']" method="post" :action="url('reviews/'.$record['id'])" :form-key="'dialog-'.$record['id']" layout="vertical" send-once>
                    <x-ispa::form-item name="reason" label="Reason">
                        <x-ispa::input name="reason" :value="$record['reason']" />
                    </x-ispa::form-item>
                </x-ispa::form>
            </x-ispa::modal>
        @endIspaCell
    </x-ispa::table>
</x-laravel::page>
