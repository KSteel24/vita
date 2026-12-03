/** Tiny decorative bar sparkline; values are summarised in the card text, so this is aria-hidden. */
export function Spark({ values, color = 'var(--chart)' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values)
  const w = 100 / values.length
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      {values.map((v, i) => {
        const h = Math.max(2, (v / max) * 26)
        return <rect key={i} x={i * w + w * 0.18} y={28 - h} width={w * 0.64} height={h} rx="1.6" fill={color} opacity={i === values.length - 1 ? 1 : 0.45} />
      })}
    </svg>
  )
}
