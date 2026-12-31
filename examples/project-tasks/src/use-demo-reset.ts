import { confirm } from '@ispa-tech/element-react'
import { api } from './api'
import { done as say } from './notify'

/** Puts the starting data back, after a question. `done` loads the screen again. */
export const askDemoReset = (done: () => void) =>
  confirm({
    title: 'Reset the demo data?',
    content: 'Every project, task and change you made is replaced with the starting data.',
    okText: 'Reset data',
    okType: 'danger',
    onOk: () => {
      api.reset()
      say('Demo data reset')
      done()
    },
  })

export const askDemoEmpty = (done: () => void) =>
  confirm({
    title: 'Delete every project and task?',
    content: 'It shows how the application starts. Reset demo data brings the starting data back.',
    okText: 'Delete all',
    okType: 'danger',
    onOk: () => {
      api.empty()
      say('Every project and task deleted')
      done()
    },
  })
