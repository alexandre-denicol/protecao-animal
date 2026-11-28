export default function AdminMessageBox({ message }: { message: string | null }) {
  if (!message) {
    return (
      <p className="mt-3 text-sm text-[var(--color-text-muted)]">
        Sem mensagem adicional.
      </p>
    )
  }

  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
        Mensagem
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-main)]">
        {message}
      </p>
    </div>
  )
}
