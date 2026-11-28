import AdminStatusBadge from './StatusBadge'

export default function ReadStatusBadge({
  lida,
  readLabel,
  unreadLabel,
}: {
  lida: boolean
  readLabel: string
  unreadLabel: string
}) {
  return (
    <AdminStatusBadge tone={lida ? 'neutral' : 'warning'}>
      {lida ? readLabel : unreadLabel}
    </AdminStatusBadge>
  )
}
