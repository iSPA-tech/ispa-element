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
        'confirm.type-to-confirm' => __('ispa-element::element.confirm.type_to_confirm'),
        'notification.dismiss' => __('ispa-element::element.notification.dismiss'),
        'tree.error' => __('ispa-element::element.tree.error'),
        'cascader.empty' => __('ispa-element::element.cascader.empty'),
        'cascader.clear' => __('ispa-element::element.cascader.clear'),
        'cascader.remove' => __('ispa-element::element.cascader.remove'),
        'upload.remove' => __('ispa-element::element.upload.remove'),
        'upload.uploading' => __('ispa-element::element.upload.uploading'),
        'upload.progress' => __('ispa-element::element.upload.progress'),
        'upload.done' => __('ispa-element::element.upload.done'),
        'upload.error' => __('ispa-element::element.upload.error'),
        'upload.error_detail' => __('ispa-element::element.upload.error_detail'),
        'upload.failed' => __('ispa-element::element.upload.failed'),
        'upload.wait' => __('ispa-element::element.upload.wait'),
    ];
@endphp
<script type="application/json" data-ispa-strings>{!! json_encode($strings, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
