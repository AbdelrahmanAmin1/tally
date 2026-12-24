// localStorage can be missing or blocked (private modes, sandboxed previews).
// Fall back to memory so the app keeps working for the session.
const mem = new Map<string, string>()

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return mem.get(key) ?? null
    }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      mem.set(key, value)
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      mem.delete(key)
    }
  },
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
