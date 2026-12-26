<div class="max-w-xl p-6">
    <h2 class="mb-4 text-sm font-semibold">Item states</h2>
    <x-ispa::form layout="vertical">
        <x-ispa::form-item label="Success" name="a" validate-status="success"><x-ispa::input name="a" value="Paris" /></x-ispa::form-item>
        <x-ispa::form-item label="Warning" name="b" validate-status="warning" help="This name is close to another parish."><x-ispa::input name="b" /></x-ispa::form-item>
        <x-ispa::form-item label="Error" name="c" required validate-status="error" help="Enter the city"><x-ispa::input name="c" /></x-ispa::form-item>
        <x-ispa::form-item label="With extra" name="d" extra="Shown under the field."><x-ispa::input name="d" value="Checking" /></x-ispa::form-item>
    </x-ispa::form>
</div>
