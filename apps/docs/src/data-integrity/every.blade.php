{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: every control that holds a value in a form, each with a value of its own. --}}
@php
    $options = [['value' => 'a', 'label' => 'One'], ['value' => 'b', 'label' => 'Two'], ['value' => 'c', 'label' => 'Three']];
    $places = [['value' => 'vn', 'label' => 'Vietnam', 'children' => [['value' => 'hue', 'label' => 'Hue'], ['value' => 'hanoi', 'label' => 'Hanoi']]]];
@endphp
<x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Every">
  <div><button type="submit">Save</button> <button type="reset">Reset</button></div>
  <div data-control="input"><x-ispa::input name="input" aria-label="Input" value="old" allow-clear /></div>
  <div data-control="textarea"><x-ispa::textarea name="textarea" aria-label="Textarea" value="old" show-count /></div>
  <div data-control="number"><x-ispa::input-number name="number" aria-label="Number" :value="0" /></div>
  <div data-control="checkbox"><x-ispa::checkbox name="checkbox" value="yes">Checkbox</x-ispa::checkbox></div>
  <div data-control="boxes"><x-ispa::checkbox-group name="boxes" :options="$options" :model-value="['a']" :max="2" /></div>
  <div data-control="radios"><x-ispa::radio-group name="radios" :options="$options" model-value="a" /></div>
  <div data-control="switch"><x-ispa::switch name="switch" aria-label="Switch" text-on="On" text-off="Off" /></div>
  <div data-control="select"><x-ispa::select name="select" aria-label="Select" :options="$options" value="a" show-search option-filter-prop="label" /></div>
  <div data-control="selects"><x-ispa::select name="selects" aria-label="Selects" :options="$options" :value="['a']" multiple option-filter-prop="label" /></div>
  <div data-control="cascader"><x-ispa::cascader name="cascader" aria-label="Cascader" :options="$places" :value="['vn', 'hue']" /></div>
  <div data-control="complete"><x-ispa::auto-complete name="complete" aria-label="Complete" :options="['old', 'new']" value="old" /></div>
  <div data-control="slider"><x-ispa::slider name="slider" aria-label="Slider" :value="20" /></div>
  <div data-control="rate"><x-ispa::rate name="rate" aria-label="Rate" :value="2" /></div>
  <div data-control="otp"><x-ispa::otp-input name="otp" label="Code" model-value="12" /></div>
  <div data-control="color"><x-ispa::color-input name="color" aria-label="Colour" value="#112233" :presets="['#445566']" contrast-with="#ffffff" /></div>
  <div data-control="chips"><x-ispa::chip-group name="chips" label="Chips" :options="$options" value="a" /></div>
  <div data-control="tree"><x-ispa::tree name="tree" checkable default-expand-all :checked-keys="['hue']" :tree-data="[['key' => 'vn', 'title' => 'Vietnam', 'children' => [['key' => 'hue', 'title' => 'Hue'], ['key' => 'hanoi', 'title' => 'Hanoi']]]]" /></div>
  <div data-control="date"><x-ispa::date-picker name="date" aria-label="Date" format="DD/MM/YYYY" value-format="YYYY-MM-DD" value="2026-01-15" /></div>
  <div data-control="range"><x-ispa::range-picker name="range" format="DD/MM/YYYY" value-format="YYYY-MM-DD" :value="['2026-01-10', '2026-01-20']" /></div>
  <div data-control="time"><x-ispa::time-picker name="time" aria-label="Time" format="HH:mm" value-format="HH:mm" value="09:00" /></div>
  <div data-control="times"><x-ispa::time-range-picker name="times" format="HH:mm" value-format="HH:mm" :model-value="['08:00', '17:30']" /></div>
  <div data-control="upload"><x-ispa::upload name="upload" aria-label="Upload"><button type="button">Choose a file</button></x-ispa::upload></div>
  <div data-control="order"><x-ispa::sortable-list name="order"><x-ispa::sortable-list.item value="1" label="First">First</x-ispa::sortable-list.item><x-ispa::sortable-list.item value="2" label="Second">Second</x-ispa::sortable-list.item></x-ispa::sortable-list></div>
  {{-- The page holds these: the markup has no value, or another one. --}}
  <div x-data="{ number: 5, slider: 40, complete: 'old', lent: true, select: 'b', date: '2026-01-15', range: ['2026-01-10', '2026-01-20'], time: '09:00', times: ['08:00', '17:30'] }">
    <div data-control="held_number"><x-ispa::input-number name="held_number" aria-label="Held number" x-model="number" /></div>
    <div data-control="held_slider"><x-ispa::slider name="held_slider" aria-label="Held slider" :value="20" x-model="slider" /></div>
    <div data-control="held_complete"><x-ispa::auto-complete name="held_complete" aria-label="Held complete" :options="['old', 'new']" x-model="complete" /></div>
    <div data-control="held_switch"><x-ispa::switch name="held_switch" aria-label="Held switch" x-model="lent" /></div>
    <div data-control="held_select"><x-ispa::select name="held_select" aria-label="Held select" :options="$options" show-search option-filter-prop="label" x-model="select" /></div>
    <div data-control="held_date"><x-ispa::date-picker name="held_date" aria-label="Held date" format="DD/MM/YYYY" value-format="YYYY-MM-DD" x-model="date" /></div>
    <div data-control="held_range"><x-ispa::range-picker name="held_range" format="DD/MM/YYYY" value-format="YYYY-MM-DD" x-model="range" /></div>
    <div data-control="held_time"><x-ispa::time-picker name="held_time" aria-label="Held time" format="HH:mm" value-format="HH:mm" x-model="time" /></div>
    <div data-control="held_times"><x-ispa::time-range-picker name="held_times" format="HH:mm" value-format="HH:mm" x-model="times" /></div>
  </div>
</x-ispa::form>
