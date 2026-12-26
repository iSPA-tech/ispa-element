import { IspaProvider, toast, useIspaConfig } from '@ispa-tech/element-react-native'
import { useEffect, useRef, useState, type ComponentRef, type ComponentType, type RefObject } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'

/** Pictures of the samples for the documentation site: shots.mjs starts the app with this address and says what to show. */
export const shotServer = process.env.EXPO_PUBLIC_SHOTS

type Job = { id: string; theme: 'light' | 'dark' }
type Fiber = { tag: number; memoizedProps?: Record<string, unknown>; child: Fiber | null; sibling: Fiber | null }
type PageRef = ComponentRef<typeof View>
type Samples = { context: (folder: string, deep: boolean, files: RegExp) => (name: string) => { default: ComponentType } }

const samples = (require as unknown as Samples).context('./examples', false, /\.tsx$/)

/** Which of its buttons are pressed before a sample shows its component. */
const presses: Record<string, number[]> = {
  'date-picker': [0], drawer: [0], lightbox: [0], modal: [0], popconfirm: [0], popover: [0], 'range-picker': [0], select: [1],
  'time-picker': [0], 'time-range-picker': [0], toast: [0, 1], tooltip: [0],
}
/** With something open, a picture shows this much of the screen, from the bottom up. */
const openHeight = (id: string) => (id === 'range-picker' ? 740 : 640)
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** What handles a press in the views inside another one. A native view (tag 5) has `onClick`, and a button `onLongPress`. */
function handlers(root: PageRef | null, prop: string) {
  const found: Array<(event: unknown) => void> = []
  const walk = (fiber: Fiber | null) => {
    for (let one = fiber; one; one = one.sibling) {
      const handler = one.memoizedProps?.[prop]
      if (typeof handler === 'function' && (prop !== 'onClick' || one.tag === 5)) found.push(handler as (event: unknown) => void)
      walk(one.child)
    }
  }
  walk((root as unknown as { __internalInstanceHandle: Fiber } | null)?.__internalInstanceHandle.child ?? null)
  return found
}

export function Shots() {
  const [job, setJob] = useState<Job | null>(null)
  const page = useRef<PageRef>(null)
  // The part of the screen that belongs to the picture.
  const part = useRef({ top: 0, height: 0 })

  useEffect(() => {
    void (async () => {
      for (;;) {
        const next = (await (await fetch(`${shotServer}/job`)).json()) as Job | null
        if (!next) return
        setJob(next)
        await wait(500)
        if (next.id === 'action-bar') {
          // The bar comes with the first change.
          handlers(page.current, 'onChangeText')[0]?.('Stoneware mug, blue')
          await wait(500)
        }
        for (const index of presses[next.id] ?? []) {
          handlers(page.current, next.id === 'tooltip' ? 'onLongPress' : 'onClick')[index]?.({})
          await wait(300)
        }
        if (presses[next.id]) await wait(700)
        await fetch(`${shotServer}/ready`, { method: 'POST', body: JSON.stringify(part.current) })
        setJob(null)
        toast.destroy()
        await wait(400)
      }
    })()
  }, [])

  return (
    <SafeAreaProvider>
      <IspaProvider colorScheme={job?.theme ?? 'light'}>{job && <Page id={job.id} page={page} part={part} />}</IspaProvider>
    </SafeAreaProvider>
  )
}

function Page({ id, page, part }: { id: string; page: RefObject<PageRef | null>; part: RefObject<{ top: number; height: number }> }) {
  const { theme } = useIspaConfig()
  const insets = useSafeAreaInsets()
  const screen = useWindowDimensions()
  const open = !!presses[id]
  const top = open ? screen.height - openHeight(id) : insets.top
  const Sample = samples(`./${id}.tsx`).default
  // The small panels beside a button have room on every side in the middle.
  const centred = id === 'popover' || id === 'tooltip'
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg, paddingTop: top, justifyContent: centred ? 'center' : 'flex-start', alignItems: centred ? 'center' : 'stretch' }}>
      <View
        ref={page}
        collapsable={false}
        style={{ padding: 24, flex: id === 'toast' ? 1 : undefined }}
        onLayout={({ nativeEvent }) => {
          // The viewer of a photo takes the whole screen.
          part.current = id === 'lightbox' ? { top: 0, height: screen.height } : { top, height: open ? openHeight(id) : nativeEvent.layout.height }
        }}
      >
        <Sample />
      </View>
    </View>
  )
}
