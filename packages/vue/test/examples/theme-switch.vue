<script setup lang="ts">
import { applyTheme, IThemeSwitch, readTheme } from '@ispa-tech/element-vue'

// In an application this line stands in the entry, before `mount`, so a stored theme is there at once.
applyTheme(readTheme())
</script>

<template>
  <IThemeSwitch />
</template>
