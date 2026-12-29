<?php

return [
    /*
     * `youtube_poster`: whether `<x-ispa::embed>` shows the picture of a YouTube video that has no `poster` of its own.
     * The picture is loaded from i.ytimg.com with the page, before any press. `false` asks nothing of Google until the
     * visitor presses. The `youtube-poster` attribute of a tag wins over this setting.
     */
    'embed' => [
        'youtube_poster' => true,
    ],

    /*
     * Icon name to SVG path, for a 24 by 24 view box (the Material Design Icons format).
     * The package ships only the icons its own components draw. Add the icons a site passes to
     * `<x-ispa::empty icon="...">`. An unknown name draws `reload-alert`.
     * Paths: Material Design Icons (Pictogrammers), Apache License 2.0.
     */
    'icons' => [
        'inbox-outline' => 'M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19Z',
        'arrow-up' => 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z',
        'arrow-down' => 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z',
        'check' => 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
        'reload-alert' => 'M2 12C2 17 6 21 11 21C13.4 21 15.7 20.1 17.4 18.4L15.9 16.9C14.6 18.3 12.9 19 11 19C4.8 19 1.6 11.5 6.1 7.1S18 5.8 18 12H15L19 16H19.1L23 12H20C20 7 16 3 11 3S2 7 2 12M10 15H12V17H10V15M10 7H12V13H10V7',
    ],
];
