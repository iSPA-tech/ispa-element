import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import BooksPage from './pages/BooksPage.vue'
import DashboardPage from './pages/DashboardPage.vue'
import LendPage from './pages/LendPage.vue'
import LoansPage from './pages/LoansPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import ReaderPage from './pages/ReaderPage.vue'
import ReadersPage from './pages/ReadersPage.vue'

export const router = createRouter({
  // The folder the application is served from: `vite build --base=/library/`.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: DashboardPage, meta: { title: 'Today' } },
    { path: '/lend', component: LendPage, meta: { title: 'Lend a book' } },
    { path: '/loans', component: LoansPage, meta: { title: 'Loans and returns' } },
    { path: '/books', component: BooksPage, meta: { title: 'Books' } },
    { path: '/readers', component: ReadersPage, meta: { title: 'Readers' } },
    { path: '/readers/:id', component: ReaderPage, props: true, meta: { title: 'Reader' } },
    { path: '/:rest(.*)*', component: NotFoundPage, meta: { title: 'Page not found' } },
  ],
  scrollBehavior: (to, from) => (to.path === from.path ? undefined : { top: 0 }),
})

router.afterEach((to, from) => {
  document.title = `${String(to.meta.title)} · Library Desk`
  // A new screen starts at its content, so the keyboard and a screen reader do not stay in the navigation.
  if (from.matched.length && to.path !== from.path) {
    void nextTick(() => {
      const main = document.getElementById('main')
      // A desk page has already put the focus in its first field.
      if (!main?.contains(document.activeElement)) main?.focus({ preventScroll: true })
    })
  }
})
