import { AnimatePresence, m } from 'framer-motion'
import { create } from 'zustand'

/** Optional action on a toast, e.g. "Rückgängig" after a one-tap entry. Shown longer so it can be reached. */
export interface ToastAction { label: string; run: () => void }
interface T { msg: string | null; action: ToastAction | null; show: (m: string, action?: ToastAction) => void }
let timer: ReturnType<typeof setTimeout> | undefined
export const useToast = create<T>((set) => ({
  msg: null,
  action: null,
  show: (m, action) => { clearTimeout(timer); set({ msg: m, action: action ?? null }); timer = setTimeout(() => set({ msg: null, action: null }), action ? 5000 : 3200) },
}))
export const toast = (m: string, action?: ToastAction) => useToast.getState().show(m, action)

export function Toaster() {
  const msg = useToast((s) => s.msg)
  const action = useToast((s) => s.action)
  return (
    <div className="pointer-events-none absolute inset-x-0 z-50 flex justify-center px-4" style={{ bottom: 'calc(92px + var(--sab))' }} role="status" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <m.div key={msg} className="glass glass-sm px-4 py-3 text-sm font-bold" style={{ background: 'var(--glass-strong)' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            {msg}
            {action && (
              <button type="button" className="pointer-events-auto ml-3 min-h-[44px] border-0 bg-transparent px-2 text-sm font-bold underline"
                style={{ color: 'inherit' }} onClick={() => { const a = action; useToast.setState({ msg: null, action: null }); a.run() }}>{action.label}</button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
