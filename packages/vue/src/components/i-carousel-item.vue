<!--
  What it does: One slide of a carousel, a group named by its place in the strip.
  How to use it: props none; slots default; events none.
  Footprint: fluid, min-width the carousel width divided by perView, height its content, or the ratio set by the carousel aspect.
  Needs: none.
  Docs: https://element.ispa.tech/components/carousel-item
-->
<script setup lang="ts">
defineOptions({ name: 'ICarouselItem' })
</script>

<template>
  <div class="i-carousel-item aspect-(--carousel-aspect) min-w-0 shrink-0 grow-0 snap-start" role="group" aria-roledescription="slide">
    <slot />
  </div>
</template>
