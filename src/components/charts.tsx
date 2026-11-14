import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { FunnelRow } from '../lib/types'
import { CANDIDATE_STATUS_ORDER, candidateStatusLabel } from './status'

export const tooltipStyle = {
  contentStyle: {
    background: '#0a0a0a',
    border: '1px solid rgba(255,255,255,0.18)',
    borderRadius: 8,
    color: '#fff',
    fontSize: 12,
  },
  itemStyle: { color: '#fff' },
  labelStyle: { color: 'rgba(255,255,255,0.6)' },
  cursor: { fill: 'rgba(255,255,255,0.04)' },
}

export const axisProps = {
  stroke: 'rgba(255,255,255,0.35)',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
}

/** Horizontal funnel bars in pipeline order, one row per status. */
export function FunnelChart({ rows, height = 300 }: { rows: FunnelRow[]; height?: number }) {
  const data = CANDIDATE_STATUS_ORDER.map((status) => ({
    status,
    label: candidateStatusLabel(status),
    count: rows.find((r) => r.status === status)?._count ?? 0,
  })).filter((d) => d.count > 0 || ['PARSED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'HIRED'].includes(d.status))
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
        <XAxis type="number" {...axisProps} allowDecimals={false} domain={[0, max]} />
        <YAxis type="category" dataKey="label" {...axisProps} width={96} />
        <Tooltip {...tooltipStyle} formatter={(v) => [v, 'Candidates']} />
        <Bar dataKey="count" radius={[0, 3, 3, 0]} barSize={14}>
          {data.map((d, i) => (
            <Cell key={d.status} fill="var(--brand)" fillOpacity={d.status === 'REJECTED' ? 0.3 : 1 - i * 0.06} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
