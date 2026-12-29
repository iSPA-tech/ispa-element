// Inline outline icons, so the application needs no icon package.
const icon = (path: string) => (
  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
)

export const HomeIcon = icon('m3 12 9-9 9 9M5 10v10h5v-5h4v5h5V10')
export const BoxIcon = icon('M21 7.5 12 3 3 7.5m18 0-9 4.5m9-4.5v9L12 21m0-9L3 7.5m9 4.5v9M3 7.5v9L12 21')
export const MenuIcon = icon('M4 7h16M4 12h16M4 17h16')
export const PlusIcon = icon('M12 5v14M5 12h14')
export const SunIcon = icon('M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z')
export const MoonIcon = icon('M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500Z')
