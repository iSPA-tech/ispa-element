{{-- A component of an application that makes the key of its form from a prop of the same name. --}}
@props(['formKey'])
<x-ispa::form method="post" :form-key="'reject-'.$formKey" error-summary><x-ispa::form-item name="f" label="F"><x-ispa::input name="f" value="own" /></x-ispa::form-item></x-ispa::form>
