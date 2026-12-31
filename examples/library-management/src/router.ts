import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import BookPage from './pages/BookPage.vue'
import BooksPage from './pages/BooksPage.vue'
import DashboardPage from './pages/DashboardPage.vue'
import LendPage from './pages/LendPage.vue'
import LoansPage from './pages/LoansPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import ReaderPage from './pages/ReaderPage.vue'
import ReadersPage from './pages/ReadersPage.vue'
import { clearMessage } from './notify'

/** The title of `index.html`, which a link preview shows as well. */
const HOME_TITLE = document.title

export const router = createRouter({
  // The folder the application is served from: `vite build --base=/showcase/library/`.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: DashboardPage, meta: { title: 'Today' } },
    { path: '/lend', component: LendPage, meta: { title: 'Lend a book' } },
    { path: '/loans', component: LoansPage, meta: { title: 'Loans and returns' } },
    { path: '/books', component: BooksPage, meta: { title: 'Books' } },
    { path: '/books/:id', component: BookPage, props: true, meta: { title: 'Book' } },
    { path: '/readers', component: ReadersPage, meta: { title: 'Readers' } },
    { path: '/readers/:id', component: ReaderPage, props: true, meta: { title: 'Reader' } },
    { path: '/:rest(.*)*', component: NotFoundPage, meta: { title: 'Page not found' } },
  ],
  scrollBehavior: (to, from) => (to.path === from.path ? undefined : { top: 0 }),
})

router.afterEach((to, from) => {
  document.title = to.path === '/' ? HOME_TITLE : `${String(to.meta.title)} · Library Desk`
  // What was said about the last screen is not left over the next one.
  if (to.path !== from.path) clearMessage()
  // A new screen starts at its content, so the keyboard and a screen reader do not stay in the navigation.
  if (from.matched.length && to.path !== from.path) {
    void nextTick(() => {
      const main = document.getElementById('main')
      // A desk page has already put the focus in its first field.
      if (!main?.contains(document.activeElement)) main?.focus({ preventScroll: true })
    })
  }
})
