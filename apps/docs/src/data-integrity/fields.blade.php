{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: one of each picker with an old value, in a form that is really sent. --}}
<x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Loan" layout="vertical">
  <p><button type="submit">Save</button></p>
  <p><label>Title <input name="title" value="Loan"></label></p>
  <x-ispa::form-item name="due"><x-ispa::date-picker name="due" aria-label="Due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" value="2026-01-15" /></x-ispa::form-item>
  <x-ispa::form-item name="period"><x-ispa::range-picker name="period" :show-time="['format' => 'HH:mm']" format="DD/MM/YYYY HH:mm" value-format="YYYY-MM-DD HH:mm" :value="['2026-01-10 08:00', '2026-01-20 17:00']" /></x-ispa::form-item>
  <x-ispa::form-item name="at"><x-ispa::time-picker name="at" aria-label="At" format="HH:mm" value-format="HH:mm" value="09:00" /></x-ispa::form-item>
</x-ispa::form>
