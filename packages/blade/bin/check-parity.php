#!/usr/bin/env php
<?php

/**
 * Closing check of the Blade parity work: every contract in packages/contracts/components/ except `chart` has a Blade view
 * (`<x-ispa::id>`) or, for the imperative `confirm` and `notification`, an Alpine magic; and every one has a gate example
 * in apps/docs/src/blade/ (a child component such as `tab-panel` is covered by the example of its parent, listed in CHILD_OF). Prints one line for each contract and exits 1 when something is missing.
 */
$package = dirname(__DIR__);
$repository = dirname($package, 2);
$contracts = glob($repository.'/packages/contracts/components/*.md');
sort($contracts);

const OUT_OF_SCOPE = ['chart' => 'its Vue twin needs a chart engine that has no Blade or Alpine path yet'];
// Child components, drawn inside the example of the component they belong to.
const CHILD_OF = [
    'carousel-item' => 'carousel', 'checkbox-group' => 'checkbox', 'collapse-panel' => 'collapse', 'descriptions-item' => 'descriptions', 'list-item' => 'list',
    'list-item-meta' => 'list', 'menu-divider' => 'menu', 'menu-item' => 'menu', 'radio' => 'radio-group', 'radio-button' => 'radio-group',
    'select-opt-group' => 'select', 'select-option' => 'select', 'tab-panel' => 'tabs', 'timeline-item' => 'timeline',
];
const MAGICS = ['confirm' => '$ispaConfirm and x-ispa-confirm', 'notification' => '$ispaNotify'];

$hasExample = fn (string $id) => glob("{$repository}/apps/docs/src/blade/{$id}/*.blade.php") !== [];
$missing = 0;
foreach ($contracts as $file) {
    $id = basename($file, '.md');
    if (isset(OUT_OF_SCOPE[$id])) {
        printf("%-20s out of scope: %s\n", $id, OUT_OF_SCOPE[$id]);

        continue;
    }
    $surface = is_file("{$package}/resources/views/components/{$id}.blade.php") ? "<x-ispa::{$id}>" : (MAGICS[$id] ?? null);
    $example = $hasExample($id) ? $id : null;
    if ($example === null && isset(CHILD_OF[$id])) {
        $example = $hasExample(CHILD_OF[$id]) ? CHILD_OF[$id].' (parent)' : null;
    }
    printf("%-20s %-34s %s\n", $id, $surface ?? 'MISSING view or magic', $example ? "example: {$example}" : 'MISSING gate example');
    $missing += ($surface === null) + ($example === null);
}
echo $missing === 0 ? "\nAll contracts are covered.\n" : "\n{$missing} gap(s).\n";
exit($missing === 0 ? 0 : 1);
