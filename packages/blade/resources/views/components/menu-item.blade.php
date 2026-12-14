{{--
  What it does: One entry of a menu.
  How to use it: props danger, disabled, key, href; slots default, icon (`<x-slot:icon>`); events: the menu reports the
  click as `menu-click` with the `key`. Put it inside `<x-ispa::menu>`.
  Why markers: the menu needs to know every item (selected keys, the look of its mode, `item_<position>` default keys), so the
  item writes itself as one marker comment and the menu draws the list (the technique `descriptions-item` uses). Attributes
  on the tag therefore have no element to land on.
  Deviation from the Vue twin: `key` is a prop (Vue reads the vnode key) and `href` makes the item a link (`<a role="menuitem">`
  inside `<li role="none">`); a disabled item is never a link.
  Footprint: fluid, height 32px: 5px 12px padding and a line height of 22px.
  Vue twin: i-menu-item.
--}}
@props([
    'danger' => false,
    'disabled' => false,
    'key' => '',
    'href' => '',
])
{!! \IspaTech\Element\Blade\Menus::itemMarker(
    (string) $key,
    \IspaTech\Element\Blade\Menus::on($danger),
    \IspaTech\Element\Blade\Menus::on($disabled),
    (string) $href,
    isset($icon) && filled((string) $icon) ? (string) $icon : null,
    (string) $slot,
) !!}
