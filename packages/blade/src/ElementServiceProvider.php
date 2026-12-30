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
        // The content of a table cell. A slot renders once, before its component; this one is kept as a function that the table calls for each row.
        Blade::directive('ispaCell', fn (string $key): string => "<?php \\IspaTech\\Element\\Blade\\Tables::cell(\$__env, {$key}, (function (array \$__scope) use (\$__env) { return function (\$record, \$value, \$index) use (\$__scope, \$__env) { extract(\$__scope, EXTR_SKIP); ?>");
        Blade::directive('endIspaCell', fn (): string => '<?php }; })(get_defined_vars())); ?>');
        $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'ispa-element');

        if ($this->app->runningInConsole()) {
            $this->publishes([__DIR__.'/../config/ispa-element.php' => config_path('ispa-element.php')], 'ispa-element-config');
            $this->publishes([__DIR__.'/../resources/lang' => $this->app->langPath('vendor/ispa-element')], 'ispa-element-lang');
        }
    }
}
