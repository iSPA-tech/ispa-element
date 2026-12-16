<div class="grid max-w-xl gap-8 p-6">
    <x-ispa::countdown to="2027-01-04T10:30:00+07:00" label="Sale ends" locale="en" />
    <x-ispa::countdown to="2027-01-04T10:30:00+07:00" :units="['hours', 'minutes']" label="Doors open" locale="en" :show-date="false" />
</div>
