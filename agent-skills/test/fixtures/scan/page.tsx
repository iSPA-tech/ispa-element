// A line with the word WRONG in a comment is wrong code; every other line is correct code.
import { IButton, IButton as Btn, IInput, IModal } from '@ispa-tech/element-react'
import { AppModal } from './ui'

const Local = IButton

export function Page({ rest, ...props }: Props) {
  const ref = useRef<HTMLButtonElement>(null)
  return (
    <>
      <IButton key="a" ref={ref} id="a" className="b" data-test="x" aria-label="Save" role="button" title="t" />
      <IButton variant={primary ? 'solid' : 'outlined'} size={size} disabled={!ready} onClick={() => go(1 > 0)} />
      <IButton {...rest} />
      <IButton onMouseEnter={hover} onKeyDown={key} tabIndex={0} />
      <IInput value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" name="email" />
      <IModal open={open} title={<span>Edit</span>} onOk={save} onCancel={close} footer={null} />
      <IModal modelValue={open} /> {/* WRONG */}
      <IModal confirmLoading={saving} /> {/* WRONG */}
      <IButton variant="primry" /> {/* WRONG */}
      <IButton loadingText="Saving" /> {/* WRONG */}
      <IButton type="primary" /> {/* WRONG */}
      <Btn variant="outlin" /> {/* WRONG */}
      <Local variant="outlin" /> {/* WRONG: a local alias */}
      <AppModal modelValue={open} />
      <IModal {...{ modelValue: open }} /> {/* WRONG: inside a spread */}
      <IButton color="red" /> {/* WRONG: the name of an old HTML attribute */}
      <IModal size="lg" /> {/* WRONG: the name of a native attribute */}
    </>
  )
}
