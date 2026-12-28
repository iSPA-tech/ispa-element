# Embed privacy: no request to Google before the press

This option is opt-in. The default of `<x-ispa::embed>` is unchanged: a site that does nothing renders the same HTML as
before. A later change of the default would be announced separately.

## Which releases have it

No release up to 2026.12.19 has the attribute or the site setting. In those releases `:youtube-poster="false"` does
nothing: the picture is still loaded. Before relying on either, check that
`vendor/ispa-tech/element-blade/resources/views/components/embed.blade.php` names `youtubePoster` (the attribute) and that
`vendor/ispa-tech/element-blade/config/ispa-element.php` has an `embed` entry (the site setting).

## What happens today

The player of a video or a map is created only after the visitor presses the button. One request is still made earlier:
a YouTube embed without its own `poster` shows the picture of the video, and the browser loads it from `i.ytimg.com` with
the page (lazily, so when the box comes near the screen). Vimeo embeds, maps and other pages behind a facade make no
such request.

## Who should turn it on

A site should turn it on when its privacy notice or its consent rules say that nothing is sent to a third party before
the visitor agrees or acts, or when its content security policy does not allow images from `i.ytimg.com`.

## What changes for the visitor

A YouTube embed shows a neutral panel with the same play button and label, not the picture of the video. The box keeps
its size, so the layout does not move. Pressing it loads the player as before. A picture that the site hosts itself
(`poster="/images/welcome.jpg"`) shows an image without a request to a third party.

Without JavaScript the control is a link to the original address, with or without this option. Pressing it leaves the
page and opens the video or the map on the third party's site.

## Turn it on for one embed

```blade
<x-ispa::embed src="https://youtu.be/VIDEO_ID" title="Welcome film" :youtube-poster="false" />
```

## Turn it on for the whole site

Publish the configuration file, unless the site has it already:

```bash
php artisan vendor:publish --tag=ispa-element-config
```

Then set, in `config/ispa-element.php`:

```php
'embed' => [
    'youtube_poster' => false,
],
```

A file that was published earlier has no `embed` entry; add it. Run `php artisan config:cache` again if the site caches
its configuration.

The attribute on a tag wins over the setting, so one embed can still show the picture with `youtube-poster`.

## What the option does not cover

- `:facade="false"` writes the frame at once, so the third party is contacted with the page. An embed of another page
  (not a video or a map) has no facade unless the tag sets `:facade="true"`.
- A `poster` with an address on another host is loaded with the page, including an `i.ytimg.com` address.
- After the press the player or the map loads from the third party and may set cookies or store data.
- Embeds written by hand, and HTML that stored content already holds, are not affected.

## What a site has to check

- **Where `facade` and `poster` are set.** Search the views for `<x-ispa::embed` and read the cases listed above.
- **Content security policy.** `img-src` no longer needs `i.ytimg.com` for these embeds. `frame-src` still needs the
  players (`https://www.youtube-nocookie.com`, `https://player.vimeo.com`, the map host) for after the press. Remove
  `i.ytimg.com` only when nothing else on the site uses it.
- **Consent tools.** A tool that blocks or replaces iframes until consent sees no iframe before the press. The frame is
  created by script on the press, so check that the tool still handles it, and that the visitor is not asked twice.
- **Analytics that count player loads.** The option does not change when the player loads. Reports that count requests to
  `i.ytimg.com`, or treat them as video impressions, will count fewer.
- **The look of the pages.** Where the picture matters, add a `poster` that the site hosts itself and has the right to use.

To verify, open a page with the browser's network panel, filter for `ytimg`, `youtube`, `vimeo` and `google`, and reload.
No request to them should appear before the press.

## Go back

- One embed: remove `:youtube-poster="false"`, or write `youtube-poster` when the site setting is off.
- The whole site: set `'youtube_poster' => true` or remove the `embed` entry, then run `php artisan config:cache` again if
  the site caches its configuration.

Nothing is stored, so there is no data to restore.
