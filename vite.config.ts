import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import { NodeTypes, type NodeTransform } from '@vue/compiler-dom'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Vue strips one leading ~ from asset URLs. Escape it before Vue visits each child.
const preserveSrcAlias: NodeTransform = (node) => {
  if (node.type !== NodeTypes.ROOT && node.type !== NodeTypes.ELEMENT) return

  for (const child of node.children) {
    if (child.type !== NodeTypes.ELEMENT) continue
    for (const prop of child.props) {
      if (prop.type !== NodeTypes.ATTRIBUTE || !prop.value) continue
      if (prop.name === 'srcset' && ['img', 'source'].includes(child.tag)) {
        prop.value.content = prop.value.content.replace(/(^|,\s*)~\//g, '$1~~/')
      } else if (
        (prop.name === 'src' && ['img', 'video', 'source'].includes(child.tag)) ||
        (prop.name === 'poster' && child.tag === 'video') ||
        (['href', 'xlink:href'].includes(prop.name) && ['image', 'use'].includes(child.tag))
      ) {
        prop.value.content = prop.value.content.replace(/^~\//, '~~/')
      }
    }
  }
}

export default defineConfig({
  plugins: [
    vue({ template: { compilerOptions: { nodeTransforms: [preserveSrcAlias] } } }),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
