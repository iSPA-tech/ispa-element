import { confirm, type ConfirmConfig, type ConfirmHandle } from '@ispa-tech/element-react'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * A question about a record of this screen. Back and Forward close it: it would otherwise stay over another screen or
 * another page of the list, and its answer would change a record that is no longer in sight.
 */
export function useQuestion() {
  const open = useRef<ConfirmHandle>(undefined)
  const { key } = useLocation()
  useEffect(() => () => open.current?.destroy(), [key])
  return (config: ConfirmConfig) => void (open.current = confirm(config))
}
