import '@ispa-tech/element-css/textarea.css'
import { ITextarea } from '@ispa-tech/element-react'

// The page of the `hostile` check has no utilities.
const Target = ({ children }: { children: React.ReactNode }) => (
  <div data-gate-target>
    {children}
  </div>
)

export default function TextareaBasic() {
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="textarea-rows">
        <h2 id="textarea-rows" className="text-sm font-semibold">Rows</h2>
        <ITextarea defaultValue="Ghi chú cho biên tập viên." rows={3} aria-label="Note" />
        <ITextarea defaultValue="One row is as tall as an input" rows={1} aria-label="One row" data-testid="one-row" />
      </section>

      <section className="space-y-2" aria-labelledby="textarea-auto">
        <h2 id="textarea-auto" className="text-sm font-semibold">Grows with the text, two to five rows</h2>
        <ITextarea defaultValue="Dòng một" autoSize={{ minRows: 2, maxRows: 5 }} aria-label="Description" data-testid="grows" />
      </section>

      <section className="space-y-2" aria-labelledby="textarea-count">
        <h2 id="textarea-count" className="text-sm font-semibold">Count and states</h2>
        <ITextarea showCount maxLength={200} placeholder="Up to 200 characters" aria-label="Summary" />
        <Target>
          <ITextarea defaultValue="Too short" status="error" aria-label="With an error" />
        </Target>
        <Target>
          <ITextarea defaultValue="Cannot edit" disabled aria-label="Disabled" />
        </Target>
      </section>
    </div>
  )
}
