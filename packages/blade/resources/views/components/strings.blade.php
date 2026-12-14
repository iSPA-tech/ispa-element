{{--
  What it does: Writes the strings that JavaScript-built UI needs (the confirm dialog's OK and Cancel, the notification's dismiss
  button, the tree's load error) in the application language, as JSON the Alpine plugin reads. Without it those texts are English.
  How to use it: put `<x-ispa::strings />` once in the layout, anywhere in the page (the head or the end of the body). No props.
  The list is `Support::JS_STRINGS`; the plugin reads the tag first and the `data-ispa-strings` attribute of `<html>` second.
--}}
@php
    $strings = [
        'confirm.ok' => __('ispa-element::element.confirm.ok'),
        'confirm.cancel' => __('ispa-element::element.confirm.cancel'),
        'notification.dismiss' => __('ispa-element::element.notification.dismiss'),
        'tree.error' => __('ispa-element::element.tree.error'),
    ];
@endphp
<script type="application/json" data-ispa-strings>{!! json_encode($strings, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
