import { getViteConfig } from 'astro/config'

export default getViteConfig({ test: { name: 'astro', environment: 'node', include: ['test/**/*.test.ts'] } } as Parameters<typeof getViteConfig>[0], { configFile: false })
