// Inline outline icons, so the application needs no icon package.
const icon = (path: string) => (
  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
)

export const OverviewIcon = icon('M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z')
export const MineIcon = icon('M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 9-6.7M15 19l2 2 4-4')
export const TasksIcon = icon('M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2')
export const ProjectsIcon = icon('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z')
export const MenuIcon = icon('M4 7h16M4 12h16M4 17h16')
export const PlusIcon = icon('M12 5v14M5 12h14')
export const ListIcon = icon('M4 6h16M4 12h16M4 18h16')
export const BoardIcon = icon('M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v12h-4z')
