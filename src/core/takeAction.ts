/** Eine Seite kann dem aktiven Navigations-Symbol eine Aktion geben (z. B. Supplements: nächste Einnahme). */
type Handler = (icon: Element) => boolean | Promise<boolean>
let handler: Handler | null = null
export const registerTake = (h: Handler | null) => { handler = h }
export const triggerTake = (icon: Element): boolean | Promise<boolean> => (handler ? handler(icon) : false)
