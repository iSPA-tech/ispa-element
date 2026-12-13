<?php

namespace IspaTech\Element\Blade;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;

/**
 * Registers the element components as anonymous Blade components in the `ispa` namespace
 * (`<x-ispa::button>`), their strings (`ispa-element::element.*`) and the icon map (`config('ispa-element.icons')`).
 */
class ElementServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/ispa-element.php', 'ispa-element');
    }

    public function boot(): void
    {
        Blade::anonymousComponentPath(__DIR__.'/../resources/views/components', 'ispa');
        $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'ispa-element');

        if ($this->app->runningInConsole()) {
            $this->publishes([__DIR__.'/../config/ispa-element.php' => config_path('ispa-element.php')], 'ispa-element-config');
            $this->publishes([__DIR__.'/../resources/lang' => $this->app->langPath('vendor/ispa-element')], 'ispa-element-lang');
        }
    }
}
