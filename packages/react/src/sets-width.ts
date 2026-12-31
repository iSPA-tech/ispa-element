const SETS_WIDTH = /(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/

/** Whether utility classes of the page set a width on the root, so that the default width steps aside. */
export const setsWidth = (className = '') => SETS_WIDTH.test(className)
