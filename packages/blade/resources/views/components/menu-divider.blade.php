{{--
  What it does: Thin line between groups of menu items.
  How to use it: props none; slots none. Put it inside `<x-ispa::menu>`, which draws the list: the divider writes itself as
  a marker comment (the technique `descriptions-item` uses) and the menu reads it back, so attributes on it have no element
  to land on.
  Footprint: fluid, 1px line with 4px above and below.
  Vue twin: i-menu-divider.
--}}
{!! \IspaTech\Element\Blade\Menus::dividerMarker() !!}
