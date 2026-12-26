import { drawerRecipe, recipeClasses } from '@ispa-tech/element-core'

/** The close button of a message: the drawer's (32px, larger under a finger), in the flow of the row instead of absolute. */
export const MESSAGE_CLOSE = `relative ${recipeClasses(drawerRecipe).parts.close!.split(' ').filter((name) => !['absolute', 'end-4', 'top-4'].includes(name)).join(' ')}`
