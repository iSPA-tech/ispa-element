<div class="grid gap-6 p-6 lg:grid-cols-2">
    <x-ispa::box>
        <x-ispa::result status="success" title="Payment received" sub-title="Order 2041 is paid. The customer gets an email with the receipt.">
            <x-slot:extra>
                <x-ispa::button variant="primary" size="md" href="/blade/button/basic.html">Back to orders</x-ispa::button>
                <x-ispa::button size="md">Print the receipt</x-ispa::button>
            </x-slot:extra>
        </x-ispa::result>
    </x-ispa::box>
    <x-ispa::box>
        <x-ispa::result status="error" title="The import stopped" sub-title="3 of 120 rows could not be read.">
            <x-slot:extra><x-ispa::button size="md">Download the error list</x-ispa::button></x-slot:extra>
            <ul class="list-disc space-y-1 pl-5">
                <li>Row 14: the email address is missing.</li>
                <li>Row 57: the date is not a date.</li>
                <li>Row 98: the price is negative.</li>
            </ul>
        </x-ispa::result>
    </x-ispa::box>
    <x-ispa::box>
        <x-ispa::result status="404" title="Page not found" sub-title="The page was moved or never existed." />
    </x-ispa::box>
    <x-ispa::box>
        <x-ispa::result status="info" title="Nothing to review" sub-title="New submissions will show up here." />
    </x-ispa::box>
</div>
