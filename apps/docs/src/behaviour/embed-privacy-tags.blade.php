{{-- A page for packages/gate/src/embed-privacy.spec.ts: a tag without youtube-poster, one that turns the picture on and one that turns it off, each with a video of its own. --}}
<div style="display:grid;grid-template-columns:repeat(4,200px);gap:8px;align-items:start">
  <x-ispa::embed id="absent" src="https://youtu.be/absentVide1" title="No attribute" />
  <x-ispa::embed id="on" src="https://youtu.be/tagOnVideo1" title="Turned on" :youtube-poster="true" />
  <x-ispa::embed id="off" src="https://youtu.be/tagOffVideo" title="Turned off" :youtube-poster="false" />
</div>
