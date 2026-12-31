/** Where the application comes from. */
export const AboutLinks = ({ className = '' }: { className?: string }) => (
  <ul role="list" aria-label="About this demonstration" className={`flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted ${className}`}>
    <li>
      <a className="underline underline-offset-2 hover:text-ink" href="https://github.com/iSPA-tech/ispa-element/tree/main/examples/project-tasks">
        Source on GitHub
      </a>
    </li>
    <li>
      <a className="underline underline-offset-2 hover:text-ink" href="https://element.ispa.tech/">
        Built with iSPA Element
      </a>
    </li>
  </ul>
)
