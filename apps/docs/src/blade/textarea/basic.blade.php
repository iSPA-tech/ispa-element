<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="textarea-rows">
        <h2 id="textarea-rows" class="text-sm font-semibold">Rows</h2>
        <x-ispa::textarea name="note" value="Ghi chú cho biên tập viên." :rows="3" aria-label="Note" />
        <x-ispa::textarea value="One row is as tall as an input" :rows="1" aria-label="One row" data-testid="one-row" />
    </section>

    <section class="space-y-2" aria-labelledby="textarea-auto">
        <h2 id="textarea-auto" class="text-sm font-semibold">Grows with the text, two to five rows</h2>
        <x-ispa::textarea name="description" value="Dòng một" :auto-size="['minRows' => 2, 'maxRows' => 5]" aria-label="Description" data-testid="grows" />
    </section>

    <section class="space-y-2" aria-labelledby="textarea-count">
        <h2 id="textarea-count" class="text-sm font-semibold">Count and states</h2>
        <x-ispa::textarea name="summary" show-count :maxlength="200" placeholder="Up to 200 characters" aria-label="Summary" />
        <x-ispa::textarea value="Too short" status="error" aria-label="With an error" />
        <x-ispa::textarea value="Cannot edit" disabled aria-label="Disabled" />
    </section>
</div>
