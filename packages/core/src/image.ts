/**
 * Report when an `<img>` has loaded or failed, also when it finished before this ran (a server-rendered page whose
 * script starts late). `on` may be called once at once, and again for a later `load` or `error` event
 * (a changed `src`). Returns a cleanup.
 */
export function watchImage(img: HTMLImageElement, on: (state: 'loaded' | 'error') => void): () => void {
  const loaded = () => on('loaded')
  const failed = () => on('error')
  img.addEventListener('load', loaded)
  img.addEventListener('error', failed)
  if (img.complete) {
    if (img.naturalWidth > 0) on('loaded')
    else if (img.currentSrc) on('error')
  }
  return () => {
    img.removeEventListener('load', loaded)
    img.removeEventListener('error', failed)
  }
}
