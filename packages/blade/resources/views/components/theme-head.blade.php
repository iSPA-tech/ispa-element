{{--
  What it does: Applies the stored theme (light, dark or system) to the page before the first paint, so a visitor who chose dark does not see a light flash.
  How to use it: put `<x-ispa::theme-head />` in `<head>`, before the stylesheet. Props nonce (for a Content-Security-Policy); slots none. It only sets `data-theme` on `<html>`.
  Footprint: none, it draws nothing.
  Vue twin: none; a Vue app calls `applyTheme(readTheme())` from `@ispa-tech/element-core` before `mount`.
--}}
@props([
    'nonce' => '',
])
<script{!! $nonce !== '' ? ' nonce="'.e($nonce).'"' : '' !!}>
(function () {
  var t
  try { t = localStorage.getItem('ispa.theme') } catch (e) {}
  var dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
})()
</script>
