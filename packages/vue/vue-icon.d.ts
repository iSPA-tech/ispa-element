// The package ships a bare .vue file with no types.
declare module '@jamescoyle/vue-icon' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{
    path: string
    type?: string
    size?: string | number
    viewbox?: string
    flip?: 'horizontal' | 'vertical' | 'both' | 'none'
    rotate?: number
  }>
  export default component
}
