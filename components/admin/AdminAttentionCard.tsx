import type { ReactNode } from 'react'

/**
 * Shared card shell for read/unread contact records (interesses, mensagens).
 * Owns only the unread visual treatment — content stays with each caller,
 * since the two workflows (WhatsApp/triagem vs. reply-only) differ enough
 * that forcing them into one card would need a pile of boolean props.
 */
export default function AdminAttentionCard({
  read,
  testId,
  children,
}: {
  read: boolean
  testId?: string
  children: ReactNode
}) {
  return (
    <article
      data-testid={testId}
      className={`admin-panel p-5 ${
        read
          ? 'border-neutral-100'
          : 'border-amber-200 bg-[linear-gradient(180deg,rgba(244,184,96,0.08),rgba(17,24,39,0.96))]'
      }`}
    >
      {children}
    </article>
  )
}
