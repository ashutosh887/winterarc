import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

export interface Codec<T> {
  parse: (raw: string) => T
  stringify: (value: T) => string
}

const JSON_CODEC: Codec<unknown> = { parse: JSON.parse, stringify: JSON.stringify }

function readRaw(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

/**
 * State that is mirrored to one localStorage key and follows changes made in
 * other tabs. `codec` lets a key keep a compact form on disk while the app
 * works with a plain object.
 */
export function useLocalStorage<T>(
  key: string,
  initial: T,
  validate?: (v: unknown) => boolean,
  codec: Codec<T> = JSON_CODEC as Codec<T>,
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [boot] = useState(() => {
    const raw = readRaw(key)
    let value = initial
    if (raw !== null) {
      try {
        const parsed = codec.parse(raw)
        if (!validate || validate(parsed)) value = parsed
      } catch { /* unreadable, so start clean */ }
    }
    return { raw, value }
  })
  const [val, setVal] = useState<T>(boot.value)
  const lastRaw = useRef<string | null>(boot.raw)
  const validateRef = useRef(validate)
  useEffect(() => { validateRef.current = validate })
  const initialRef = useRef(initial)
  useEffect(() => { initialRef.current = initial })
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    // Nothing saved and nothing changed: leave the key absent rather than store an empty value.
    if (lastRaw.current === null && val === boot.value) return
    const raw = codec.stringify(val)
    if (raw === lastRaw.current) return
    lastRaw.current = raw
    try { localStorage.setItem(key, raw) } catch { setBroken(true) }
  }, [key, val, codec, boot])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.storageArea !== localStorage) return
      if (e.newValue === null) { lastRaw.current = null; setVal(initialRef.current); return }
      if (e.newValue === lastRaw.current) return
      let next: T
      try { next = codec.parse(e.newValue) } catch { return }
      if (validateRef.current && !validateRef.current(next)) return
      lastRaw.current = e.newValue
      setVal(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, codec])

  return [val, setVal, broken]
}
