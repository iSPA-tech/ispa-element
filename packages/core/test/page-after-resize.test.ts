import { expect, it } from 'vitest'
import { pageAfterResize } from '../src/index.ts'

it.each([
  // page, size, next size, total, the page that holds the first item, the page of the same number
  [5, 10, 20, 95, 3, 5],
  [5, 10, 50, 95, 1, 2],
  [10, 10, 20, 95, 5, 5],
  [3, 20, 10, 95, 5, 3],
  [3, 20, 5, 95, 9, 3],
  [1, 10, 20, 0, 1, 1],
])('page %i, %i to %i a page, of %i items', (page, size, next, total, item, same) => {
  expect(pageAfterResize(page, size, next, total, 'item')).toBe(item)
  expect(pageAfterResize(page, size, next, total, 'page')).toBe(same)
})
