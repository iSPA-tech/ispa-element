---
id: embed
status: beta
summary: A video, a map or any page in a frame that keeps its box, with a poster and one button first for a video or a map, so nothing of a third party loads before the visitor asks (unless the page sets a remote poster or youtubePoster).
anatomy: [root, box, facade, poster, play-icon, frame, map-link]
api:
  props:
    src: { type: string }
    title: { type: string, default: '' }
    ratio: { type: string, default: 16/9, values: [16/9, 4/3, 1/1, auto] }
    height: { type: number, default: 360 }
    facade: { type: boolean }
    poster: { type: string, default: '' }
    youtubePoster: { type: boolean, default: false }
  slots: []
  events: []
states: [facade, loaded]
keyboard:
  - { keys: [Enter, Space], action: 'on the facade: load the frame and move the focus into it' }
aria:
  attributes: [aria-label]
motion:
  - { part: play-icon, property: [scale], duration: fast, curve: standard, reduced: appears at once }
footprint: { width: fluid, height: 'set by ratio, or by height with ratio auto; the frame replaces the facade in the same box, so nothing shifts' }
strings:
  ispa.embed.video: Video
  ispa.embed.map: Map
  ispa.embed.content: Embedded content
  ispa.embed.play: 'Play video: {title}'
  ispa.embed.show-map: 'Show map: {title}'
  ispa.embed.show: 'Show content: {title}'
  ispa.embed.open-map: Open in Google Maps
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Embed

For a YouTube or Vimeo video, a Google Map or any other page. The frame is the only thing that talks to a third party,
and with a facade it is not created until the visitor presses the button.

- `src`: the address. A YouTube address of any form (`watch?v=`, `youtu.be/`, `/live/`, `/shorts/`, `/embed/`) becomes the
  cookie-free embed address; a Vimeo page address becomes its player address; a `google.com/maps/embed` address is kept
  as it is. Any other `https:` address is kept as it is. An address with any other scheme, or text that is not an address,
  renders nothing. Blade also refuses an address with a control character, a space in the host or a backslash before the
  query, which PHP would read differently from a browser.
- A changed `src` goes back to the facade: nothing of the new address loads until the visitor asks. Every video frame,
  YouTube and Vimeo, is allowed to autoplay.
- `title`: the name of the frame. Every frame has one. When the page gives none, the name falls back to the string
  `ispa.embed.video` for a video, `ispa.embed.map` for a map and `ispa.embed.content` for any other page, and Vue
  logs a warning in development.
- `ratio`: `16/9` (default), `4/3`, `1/1`, or `auto`, which takes `height` in pixels (default 360) and suits a map.
- `facade` (default on for a video and a map, off for any other page): the box first shows a poster and one button, named by
  `ispa.embed.play`, `ispa.embed.show-map` or `ispa.embed.show` with the title. Pressing it puts the frame in the same
  box, moves the focus into the frame and, for a video, asks the player to start. The button is a link to the original
  address, so without JavaScript the content still opens.
- Without a facade the frame is written at once with `loading="lazy"`.
- `poster`: an image address. Without one the facade is a neutral panel. `youtubePoster` shows a YouTube video's own
  picture instead (`i.ytimg.com`, a plain image with no script or cookie, but still a request to Google).
  In Blade the released default differs: the picture is shown unless the page opts out, with `:youtube-poster="false"` on
  the tag, or for every embed of the site with the setting `ispa-element.embed.youtube_poster` = `false`
  (`config/ispa-element.php`). The attribute on a tag wins over the setting. In Vue the picture is off unless the page
  sets `youtubePoster`, and Vue has no site setting.
- The button shows a play icon for a video and an open icon for any other page.
- The frame always has `title`, `allowfullscreen` and `referrerpolicy="strict-origin-when-cross-origin"`.
- A map shows a link, `ispa.embed.open-map`, under the box when its address has a `q` parameter.

## Expressive

The play icon grows a little while the pointer is over the facade. Under reduced motion it does not move.
