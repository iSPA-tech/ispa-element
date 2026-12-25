import { hasCommands, onCommand } from '../../../html/src/commands.ts'
import { IspaDialog } from '../../../html/src/dialog.ts'
import { define, once } from './start.ts'

define('ispa-dialog', IspaDialog)
once('commands', () => {
  if (!hasCommands()) document.addEventListener('click', onCommand)
})
