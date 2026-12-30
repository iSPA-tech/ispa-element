import { ref } from 'vue'
import { today } from './domain/dates'

/** Today as a value screens can watch: a page left open passes midnight. */
export const currentDay = ref(today())
const check = () => void (currentDay.value = today())
setInterval(check, 60_000)
document.addEventListener('visibilitychange', check)
