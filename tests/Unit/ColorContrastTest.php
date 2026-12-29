<?php

use App\Support\ColorContrast;

test('black on white has the maximum contrast ratio', function () {
    expect(ColorContrast::ratio('#000000', '#ffffff'))->toEqualWithDelta(21.0, 0.001)
        ->and(ColorContrast::ratio('#ffffff', '#000000'))->toEqualWithDelta(21.0, 0.001)
        ->and(ColorContrast::ratio('#777777', '#777777'))->toEqualWithDelta(1.0, 0.001);
});

test('it matches known WCAG ratios', function () {
    expect(ColorContrast::ratio('#767676', '#ffffff'))->toEqualWithDelta(4.54, 0.01)
        ->and(ColorContrast::ratio('#FFC20E', '#0a0a0a'))->toBeGreaterThan(11);
});

test('it picks readable text for a background', function () {
    expect(ColorContrast::readableTextOn('#ffc20e'))->toBe(ColorContrast::DARK_TEXT)
        ->and(ColorContrast::readableTextOn('#fbfaf6'))->toBe(ColorContrast::DARK_TEXT)
        ->and(ColorContrast::readableTextOn('#0a0a0a'))->toBe(ColorContrast::LIGHT_TEXT)
        ->and(ColorContrast::readableTextOn('#161513'))->toBe(ColorContrast::LIGHT_TEXT)
        ->and(ColorContrast::isLight('#f6f4ef'))->toBeTrue()
        ->and(ColorContrast::isLight('#131312'))->toBeFalse();
});

test('it mixes a colour over a background', function () {
    expect(ColorContrast::mix('#ffffff', '#000000', 0.5))->toBe('#808080')
        ->and(ColorContrast::mix('#ffc20e', '#0a0a0a', 1))->toBe('#ffc20e')
        ->and(ColorContrast::mix('#ffc20e', '#0a0a0a', 0))->toBe('#0a0a0a');
});

test('it only accepts six digit hex colours', function () {
    expect(ColorContrast::isHex('#ffc20e'))->toBeTrue()
        ->and(ColorContrast::isHex('#FFC20E'))->toBeTrue()
        ->and(ColorContrast::isHex('#fff'))->toBeFalse()
        ->and(ColorContrast::isHex('ffc20e'))->toBeFalse()
        ->and(ColorContrast::isHex('red'))->toBeFalse()
        ->and(ColorContrast::isHex(null))->toBeFalse();

    ColorContrast::rgb('nope');
})->throws(InvalidArgumentException::class);
