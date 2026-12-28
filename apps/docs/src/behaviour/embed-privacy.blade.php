{{-- A page for packages/gate/src/embed-privacy.spec.ts: no tag names youtube-poster, so the site setting alone decides. The narrow columns keep every embed on the screen, where a lazy picture is loaded. --}}
<div style="display:grid;grid-template-columns:repeat(4,200px);gap:8px;align-items:start">
  <x-ispa::embed id="youtube" src="https://www.youtube.com/watch?v=plainVideo1" title="YouTube" />
  <x-ispa::embed id="vimeo" src="https://vimeo.com/76979871" title="Vimeo" />
  <x-ispa::embed id="map" src="https://www.google.com/maps/embed/v1/place?key=K&q=Hue+Citadel" title="Map" />
  <x-ispa::embed id="page" src="https://embed.example.test/calendar" title="Calendar" :facade="true" />
  <x-ispa::embed id="page-frame" src="https://embed.example.test/frame" title="Frame without a facade" />
</div>
