import type { AssetStatus } from '../types'

const STYLE: Record<AssetStatus, string> = {
  approved: 'bg-sage-50 text-sage',
  review: 'bg-ochre-50 text-ochre',
  draft: 'bg-sand text-muted',
  archived: 'bg-line/60 text-muted',
}

export function StatusPill({ status }: { status: AssetStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${STYLE[status]}`}>
      {status}
    </span>
  )
}
