{{--
    The frame of an admin page: a side menu that folds away (a drawer on narrow screens), breadcrumb, page heading with its actions
    and a skip link. A layout of the application wraps every page in it:

    <x-admin-shell :items="$menu" current="people">
        <x-slot:actions><x-ispa::button variant="primary" :href="route('people.create')">New person</x-ispa::button></x-slot:actions>
        ...the page...
    </x-admin-shell>

    `items` is a list of ['key' => ..., 'label' => ..., 'href' => ...]; the first one is the home page.

    The fold of the side menu needs this in resources/js/app.js, before Alpine starts. It is a component of its own, so that the page
    also works under a Content-Security-Policy that forbids `eval`.

const KEY = 'admin-sidebar'

function adminShell() {
  return {
    collapsed: false,
    init() {
      // Remembered on this device. A private window can refuse storage: the menu then starts open.
      try {
        this.collapsed = localStorage.getItem(KEY) === 'closed'
      } catch {}
    },
    get expanded() {
      return !this.collapsed
    },
    get label() {
      return this.collapsed ? 'Expand sidebar' : 'Collapse sidebar'
    },
    fold() {
      this.collapsed = !this.collapsed
      try {
        localStorage.setItem(KEY, this.collapsed ? 'closed' : 'open')
      } catch {}
    },
    /** A window made wide closes the drawer of the narrow one. */
    widened() {
      if (window.innerWidth >= 1024) this.$dispatch('ispa-dialog-close', { id: 'menu-drawer' })
    },
  }
}

Alpine.data('adminShell', adminShell)
--}}
@props(['items', 'current', 'appName' => 'Acme Admin'])
@php
    $home = $items[0];
    $page = collect($items)->firstWhere('key', $current) ?? $home;
    $trail = $page['key'] === $home['key'] ? [['label' => $home['label']]] : [['label' => $home['label'], 'href' => $home['href']], ['label' => $page['label']]];
    $link = 'block rounded-md px-3 py-2 text-sm text-ink hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold';
@endphp
{{-- `adminShell` is the script above. --}}
<div class="min-h-dvh bg-bg text-ink" x-data="adminShell" x-on:resize.window="widened">
    <a href="#content" class="sr-only rounded-md bg-surface focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-10 focus:px-3 focus:py-2">
        Skip to content
    </a>
    <header class="flex items-center gap-3 border-b border-border bg-surface p-3">
        <x-ispa::button class="lg:hidden" x-on:click="$dispatch('ispa-dialog-open', { id: 'menu-drawer' })">Menu</x-ispa::button>
        <span class="hidden lg:block">
            <x-ispa::button aria-controls="sidebar" x-bind:aria-expanded="expanded" x-on:click="fold"><span x-text="label">Collapse sidebar</span></x-ispa::button>
        </span>
        <span class="font-semibold">{{ $appName }}</span>
    </header>
    <div class="flex">
        <nav id="sidebar" aria-label="Main" class="hidden w-56 shrink-0 border-e border-border p-3 lg:block" x-bind:hidden="collapsed">
            <ul class="flex flex-col gap-1">
                @foreach ($items as $item)
                    <li><a href="{{ $item['href'] }}" class="{{ $link }}" @if ($item['key'] === $page['key']) aria-current="page" @endif>{{ $item['label'] }}</a></li>
                @endforeach
            </ul>
        </nav>
        <main id="content" tabindex="-1" class="min-w-0 flex-1 p-4">
            @if (count($trail) > 1)
                <x-ispa::breadcrumb :items="$trail" class="mb-2" />
            @endif
            <div class="flex flex-wrap items-center justify-between gap-3">
                <h1 class="text-xl font-semibold">{{ $page['label'] }}</h1>
                @isset($actions)
                    <div role="group" aria-label="Page actions" class="flex flex-wrap gap-2">{{ $actions }}</div>
                @endisset
            </div>
            <div class="mt-4">{{ $slot }}</div>
        </main>
    </div>
    <x-ispa::drawer id="menu-drawer" title="Menu" placement="left" width="min(18rem, 85vw)">
        <nav aria-label="Main">
            <ul class="flex flex-col gap-1">
                @foreach ($items as $item)
                    <li><a href="{{ $item['href'] }}" class="{{ $link }}" @if ($item['key'] === $page['key']) aria-current="page" @endif>{{ $item['label'] }}</a></li>
                @endforeach
            </ul>
        </nav>
    </x-ispa::drawer>
</div>
