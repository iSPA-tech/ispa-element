import { createRouter, createWebHistory } from 'vue-router'
import DashboardPage from './pages/DashboardPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import ProductFormPage from './pages/ProductFormPage.vue'
import ProductsPage from './pages/ProductsPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: DashboardPage, meta: { title: 'Dashboard' } },
    { path: '/products', component: ProductsPage, meta: { title: 'Products' } },
    { path: '/products/new', component: ProductFormPage, meta: { title: 'New product' } },
    { path: '/products/:id', component: ProductFormPage, props: true, meta: { title: 'Edit product' } },
    { path: '/:rest(.*)*', component: NotFoundPage, meta: { title: 'Page not found' } },
  ],
  scrollBehavior: (to, from) => (to.path === from.path ? undefined : { top: 0 }),
})
router.afterEach((to) => {
  document.title = `${String(to.meta.title)} · Element Admin`
})
