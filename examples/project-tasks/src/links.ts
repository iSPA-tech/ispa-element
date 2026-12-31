/** The folder the application is served from, with a slash at its end: `vite build --base=/showcase/tasks/`. */
export const BASE = import.meta.env.BASE_URL

/** The address of a screen for a component that takes an `href`. `routeLinks` in `App.tsx` gives the click to the router. */
export const href = (path: string) => BASE + path.slice(1)
