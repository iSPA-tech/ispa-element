import { confirm, message } from '@ispa-tech/element-vue'
import { api } from './api'

/** Puts the starting data back, after a question. `done` loads the screen again. */
export const useDemoReset = (done: () => void) => () =>
  void confirm({
    title: 'Reset the demo data?',
    content: 'Every book, loan and change you made is replaced with the starting data.',
    okText: 'Reset data',
    okType: 'danger',
    onOk: () => {
      api.reset()
      message.success('Demo data reset')
      done()
    },
  })
