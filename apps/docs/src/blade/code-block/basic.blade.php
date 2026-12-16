@php
    // The third tab is the tallest, so the block keeps that height whichever tab is shown.
    $install = [
        ['label' => 'npm', 'code' => 'npm install @ispa-tech/element-vue'],
        ['label' => 'pnpm', 'code' => 'pnpm add @ispa-tech/element-vue'],
        ['label' => 'yarn', 'code' => "yarn add @ispa-tech/element-vue\nyarn dlx ispa-element init\nyarn dev"],
    ];
    $again = [
        ['label' => 'yarn', 'code' => 'yarn add @ispa-tech/element-vue'],
        ['label' => 'npm', 'code' => 'npm install @ispa-tech/element-vue'],
    ];
    $long = 'curl --fail --silent --show-error --location --header "Accept: application/json" https://api.example.com/v1/pages?include=sections,media&per_page=100';
@endphp
<div class="grid max-w-xl gap-6 p-6">
    <x-ispa::code-block :items="$install" group="pm" language="bash" data-testid="install" />
    <p class="text-sm text-ink" data-testid="after">Text below the block. It must not move when the tab changes.</p>
    <x-ispa::code-block :items="$again" group="pm" data-testid="again" />
    <x-ispa::code-block :code="$long" language="bash" data-testid="long" />
    <x-ispa::code-block :code="$long" language="bash" wrap :copy="false" data-testid="wrapped" />
</div>
