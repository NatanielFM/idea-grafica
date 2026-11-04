// Guarda la promesa por clave para que use() de React reciba siempre la misma y no vuelva a suspender.
// shortcut: caché en memoria que nunca se invalida (los datos salen de un JSON fijo); reemplazar por TanStack Query en la fase 3.
const cache = new Map<string, Promise<unknown>>()

export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let promise = cache.get(key) as Promise<T> | undefined
  if (!promise) {
    promise = load()
    cache.set(key, promise)
  }
  return promise
}
