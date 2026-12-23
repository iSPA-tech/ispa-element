<?php

namespace IspaTech\Element\Blade;

/**
 * What the `embed` view needs to know about an address: the same reading as `parseEmbed` in `packages/core/src/embed.ts`
 * (a test feeds both the same table). Provider `youtube`, `map` or `other`; an empty `src` means nothing should be rendered.
 */
final class Embed
{
    private const NOTHING = ['provider' => 'other', 'src' => ''];

    /** @return array{provider: string, src: string, id?: string} */
    public static function parse(string $address): array
    {
        $text = trim($address);
        $parts = self::split($text);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));
        // `parse_url` and the URL standard read these differently, so neither side of the split is trusted.
        if (str_contains($host, ' ') || preg_match('/[\x00-\x1F\x7F]|^[^?#]*\\\\/', $text)) {
            return self::NOTHING;
        }
        if (! is_array($parts) || ! in_array($scheme, ['http', 'https'], true) || $host === '') {
            return self::NOTHING;
        }

        if ($host === 'youtu.be' || self::onDomain($host, 'youtube.com') || self::onDomain($host, 'youtube-nocookie.com')) {
            $id = self::youtubeId($parts, $host);

            return preg_match('/^[\w-]{6,20}$/', $id) ? ['provider' => 'youtube', 'id' => $id, 'src' => "https://www.youtube-nocookie.com/embed/{$id}?autoplay=1"] : self::NOTHING;
        }
        if (self::onDomain($host, 'vimeo.com')) {
            $id = '';
            foreach (array_reverse(explode('/', (string) ($parts['path'] ?? ''))) as $segment) {
                if (preg_match('/^\d+$/', $segment)) {
                    $id = $segment;
                    break;
                }
            }

            return $id !== '' ? ['provider' => 'other', 'id' => $id, 'src' => "https://player.vimeo.com/video/{$id}"] : self::NOTHING;
        }
        if ($scheme !== 'https') {
            return self::NOTHING;
        }
        $path = (string) ($parts['path'] ?? '');
        $map = in_array($host, ['google.com', 'www.google.com', 'maps.google.com'], true);
        if ($map && (str_starts_with($path, '/maps/embed') || ($path === '/maps' && (self::query($parts)['output'] ?? '') === 'embed'))) {
            return ['provider' => 'map', 'src' => $text];
        }

        return ['provider' => 'other', 'src' => $text];
    }

    /** The address the frame loads. Without `$play` the autoplay request of a video is removed. */
    public static function frameSrc(array $embed, bool $play): string
    {
        $src = (string) $embed['src'];
        if ($embed['provider'] === 'youtube') {
            return $play ? $src : str_replace('?autoplay=1', '', $src);
        }

        return $play && str_starts_with($src, 'https://player.vimeo.com/video/') ? $src.'?autoplay=1' : $src;
    }

    /** The poster of a YouTube video: a plain image, with no script and no cookie. */
    public static function poster(string $id): string
    {
        return "https://i.ytimg.com/vi/{$id}/hqdefault.jpg";
    }

    /** "Open in Google Maps" for an embed address with a `q` parameter; an empty string without one. */
    public static function mapLink(string $src): string
    {
        $parts = self::split($src);
        $q = is_array($parts) ? (self::query($parts)['q'] ?? '') : '';
        if (! is_string($q) || $q === '') {
            return '';
        }

        return 'https://www.google.com/maps/search/?api=1&query='.strtr(rawurlencode($q), ['%21' => '!', '%27' => "'", '%28' => '(', '%29' => ')', '%2A' => '*']);
    }

    /**
     * `parse_url`, safe for letters outside ASCII: under a UTF-8 locale on macOS it replaces some of their bytes with `_`.
     *
     * @return array<string, int|string>|false
     */
    private static function split(string $address): array|false
    {
        return parse_url((string) preg_replace_callback('/[\x80-\xFF]+/', fn (array $bytes): string => rawurlencode($bytes[0]), $address));
    }

    private static function onDomain(string $host, string $domain): bool
    {
        return $host === $domain || str_ends_with($host, '.'.$domain);
    }

    /** @return array<string, mixed> */
    private static function query(array $parts): array
    {
        parse_str((string) ($parts['query'] ?? ''), $query);

        return $query;
    }

    private static function youtubeId(array $parts, string $host): string
    {
        $segments = array_values(array_filter(explode('/', (string) ($parts['path'] ?? '')), fn ($s) => $s !== ''));
        if ($host === 'youtu.be') {
            return $segments[0] ?? '';
        }
        if (($segments[0] ?? '') === 'watch') {
            $v = self::query($parts)['v'] ?? '';

            return is_string($v) ? $v : '';
        }

        return in_array($segments[0] ?? '', ['live', 'shorts', 'embed', 'v'], true) ? ($segments[1] ?? '') : '';
    }
}
