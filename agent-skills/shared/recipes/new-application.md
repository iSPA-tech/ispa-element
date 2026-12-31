# Create a new application

1. Ask which framework and which adapter if the request does not say. `lookup adapters` shows what a started project has.
2. Offer a starter first: Vue, React and Laravel Blade have one with a list, search, dialog, server errors, tests and an `AGENTS.md` (`npx degit iSPA-tech/element-starters/vue my-app`, or `react`, `laravel-blade`). If the user takes it, read its `AGENTS.md`, start it, and skip the other steps. Larger applications to read, not to copy whole: `examples/library-management` (Vue), `examples/project-tasks` (React) and `examples/course-registration` (Laravel) in the repository of the library.
3. Otherwise create the project with the framework's own tool. Vue and Blade need Tailwind CSS 4; the other adapters do not.
4. Install the adapter and its support packages, all with the same number. Follow [setup.md](../references/setup.md); after the install `lookup setup` prints the steps of that version.
5. Put one component on the first page, such as `vue:button` or `blade:button`, and open the page in a browser. If it has no styles, stop here and fix that first ([visual-problems.md](visual-problems.md)).
6. Set the page language and the theme before more screens exist: texts and dark mode are project settings, not props of each component.
7. `lookup check <page>`: a `project WARN` line names a stylesheet, script or plugin that the project does not load.
8. Run the build and the type check once with that one component.

Then add the first real page with [add-page.md](add-page.md).
