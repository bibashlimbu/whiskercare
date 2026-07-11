import { useSyncExternalStore } from "react"

const MOBILE_BREAKPOINT = 768

function getMobileMediaQuery() {
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
}

function subscribeToMobile(callback: () => void) {
  const mql = getMobileMediaQuery()
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

export function useIsMobile() {
  const isMobile = useSyncExternalStore(
    subscribeToMobile,
    () => getMobileMediaQuery().matches,
    () => false,
  )
  return isMobile
}
