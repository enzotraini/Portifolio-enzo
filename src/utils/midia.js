import { useSyncExternalStore } from 'react'

export const REDUZIR = '(prefers-reduced-motion: reduce)'
export const RETRATO = '(max-aspect-ratio: 1/1)'

export function useMidia(consulta) {
  return useSyncExternalStore(
    (avisar) => {
      const mq = window.matchMedia(consulta)
      mq.addEventListener('change', avisar)
      return () => mq.removeEventListener('change', avisar)
    },
    () => window.matchMedia(consulta).matches,
  )
}

let webgl
export function temWebgl() {
  if (webgl === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}

export const limite = (v) => Math.min(1, Math.max(0, v))
