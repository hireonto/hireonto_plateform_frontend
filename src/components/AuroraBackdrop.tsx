/** Full-viewport animated backdrop (mesh orbs + grid + cursor spotlight). */
export function AuroraBackdrop() {
  return (
    <div className="aurora" aria-hidden>
      <div className="aurora-mesh" />
      <div className="aurora-orbs">
        <span className="aurora-orb aurora-orb-a" />
        <span className="aurora-orb aurora-orb-b" />
        <span className="aurora-orb aurora-orb-c" />
      </div>
      <div className="aurora-grid" />
      <div className="aurora-grain" />
    </div>
  )
}
