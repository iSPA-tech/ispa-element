import { Modal } from '@ispa-tech/element-vue'
import { api } from './api'
import type { BookRow } from './data/api'
import { deleteRefusalFor } from './domain/rules'
import { clearMessage, done, problem } from './notify'
import { useQuestion } from './use-question'

/** Deletes a book after a question, or says why it cannot go. `removed` runs when the question has closed and has given the focus back. */
export function useRemoveBook(removed: (book: BookRow) => unknown) {
  const ask = useQuestion()
  return (book: BookRow) => {
    const refusal = deleteRefusalFor(book.onLoan)
    if (refusal) return ask({ title: 'This book cannot be deleted', content: refusal, okText: 'Close' }, Modal.warning)
    let deleted = false
    ask({
      title: `Delete “${book.title}”?`,
      content: 'This cannot be undone. The loan history keeps the entry as a removed book.',
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        clearMessage()
        try {
          await api.removeBook(book.id)
        } catch (error) {
          problem(error)
          throw error // the question stays open
        }
        deleted = true
      },
      afterClose: async () => {
        if (!deleted) return
        await removed(book)
        done('Book deleted')
      },
    })
  }
}
