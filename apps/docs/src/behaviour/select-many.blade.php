{{-- A page for packages/gate/src/select-many.spec.ts, not an example: a select with several values in every size. --}}
@php $options = ['Hue', 'Hanoi', 'Da Lat']; @endphp
@foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
  <div data-testid="one-{{ $size }}"><x-ispa::select mode="multiple" :size="$size" :options="$options" :value="['Hue']" aria-label="One" class="w-full" /></div>
  <div data-testid="all-{{ $size }}"><x-ispa::select mode="multiple" :size="$size" :options="$options" :value="$options" aria-label="All" class="w-full" /></div>
@endforeach
