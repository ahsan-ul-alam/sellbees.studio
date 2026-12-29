<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * WCAG 2.1 colour contrast for #rrggbb colours. resources/js/lib/color.js
 * does the same in the browser for the live preview.
 */
class ColorContrast
{
    public const string DARK_TEXT = '#111111';

    public const string LIGHT_TEXT = '#ffffff';

    public static function isHex(mixed $color): bool
    {
        return is_string($color) && preg_match('/^#[0-9a-f]{6}$/i', $color) === 1;
    }

    /**
     * @return array{0: int, 1: int, 2: int}
     */
    public static function rgb(string $hex): array
    {
        if (! self::isHex($hex)) {
            throw new InvalidArgumentException("[{$hex}] is not a #rrggbb colour.");
        }

        return [
            (int) hexdec(substr($hex, 1, 2)),
            (int) hexdec(substr($hex, 3, 2)),
            (int) hexdec(substr($hex, 5, 2)),
        ];
    }

    /**
     * Relative luminance, 0 (black) to 1 (white).
     */
    public static function luminance(string $hex): float
    {
        $channels = array_map(function (int $channel): float {
            $value = $channel / 255;

            return $value <= 0.03928 ? $value / 12.92 : (($value + 0.055) / 1.055) ** 2.4;
        }, self::rgb($hex));

        return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
    }

    /**
     * Contrast ratio between two colours, 1 to 21.
     */
    public static function ratio(string $foreground, string $background): float
    {
        $lighter = max(self::luminance($foreground), self::luminance($background));
        $darker = min(self::luminance($foreground), self::luminance($background));

        return ($lighter + 0.05) / ($darker + 0.05);
    }

    /**
     * Near-black or white, whichever reads better on the background.
     */
    public static function readableTextOn(string $background): string
    {
        return self::ratio(self::DARK_TEXT, $background) >= self::ratio(self::LIGHT_TEXT, $background)
            ? self::DARK_TEXT
            : self::LIGHT_TEXT;
    }

    public static function isLight(string $color): bool
    {
        return self::readableTextOn($color) === self::DARK_TEXT;
    }

    /**
     * The colour seen when $foreground is drawn at $strength (0–1) over $background.
     */
    public static function mix(string $foreground, string $background, float $strength): string
    {
        $front = self::rgb($foreground);
        $back = self::rgb($background);

        return '#'.implode('', array_map(
            fn (int $index): string => str_pad(dechex((int) round($front[$index] * $strength + $back[$index] * (1 - $strength))), 2, '0', STR_PAD_LEFT),
            [0, 1, 2],
        ));
    }
}
