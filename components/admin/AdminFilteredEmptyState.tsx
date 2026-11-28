/**
 * Lighter-weight empty state for "no records match the current filter",
 * distinct from AdminEmptyState (which is for "no records at all").
 * Mirrors the dashed-panel treatment already used in MembersListView.
 */
export default function AdminFilteredEmptyState({
  title = 'Nenhum resultado para esse filtro.',
  description = 'Ajuste ou limpe o filtro selecionado.',
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="admin-panel border-dashed px-6 py-12 text-center">
      <p className="text-sm font-semibold text-[var(--color-text-main)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">{description}</p>
    </div>
  )
}
