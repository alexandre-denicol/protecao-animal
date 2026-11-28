import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/roles'
import { formatContactDateBR, isValidEmailAddress } from '@/lib/membership'
import type { ContactMessage } from '@/types'
import AdminAttentionCard from '@/components/admin/AdminAttentionCard'
import AdminEmptyState from '@/components/admin/AdminEmptyState'
import AdminFilteredEmptyState from '@/components/admin/AdminFilteredEmptyState'
import AdminMessageBox from '@/components/admin/AdminMessageBox'
import AdminSectionHeading from '@/components/admin/AdminSectionHeading'
import ReadStatusBadge from '@/components/admin/ReadStatusBadge'
import MarkMessageAsReadButton from './MarkMessageAsReadButton'
import SendContactReplyEmailButton from './SendContactReplyEmailButton'

export const metadata: Metadata = { title: 'Mensagens — Amiga Miau Admin' }

interface PageProps {
  searchParams: Promise<{ status?: string }>
}

const FILTERS = [
  { label: 'Todos', value: 'todos' },
  { label: 'Não lidas', value: 'nao_lidas' },
  { label: 'Lidas', value: 'lidas' },
] as const

type FilterValue = (typeof FILTERS)[number]['value']

function EmptyState() {
  return (
    <AdminEmptyState
      title="Nenhuma mensagem ainda"
      description="As mensagens enviadas pelo formulário de contato aparecerão aqui, prontas para resposta e acompanhamento."
    />
  )
}

export default async function MensagensPage({ searchParams }: PageProps) {
  const profile = await getUserProfile()

  if (!profile) redirect('/admin/login')
  if (profile.role === 'editor') redirect('/admin/sem-permissao')

  const { status: statusParam } = await searchParams
  const status: FilterValue =
    statusParam === 'nao_lidas' || statusParam === 'lidas' ? statusParam : 'todos'

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('contact_messages')
    .select('id, nome, email, assunto, mensagem, lida, created_at')
    .order('lida', { ascending: true })
    .order('created_at', { ascending: false })

  const todasAsMensagens: ContactMessage[] = error
    ? []
    : ((data ?? []) as ContactMessage[])

  const mensagens =
    status === 'nao_lidas'
      ? todasAsMensagens.filter((mensagem) => !mensagem.lida)
      : status === 'lidas'
        ? todasAsMensagens.filter((mensagem) => mensagem.lida)
        : todasAsMensagens

  const totalNaoLidas = todasAsMensagens.filter((mensagem) => !mensagem.lida).length
  const totalLidas = todasAsMensagens.length - totalNaoLidas

  return (
    <div className="admin-page" data-testid="admin-messages-page">
      <AdminSectionHeading
        eyebrow="Contato"
        title="Mensagens de contato"
        description="Acompanhe as mensagens enviadas pelo site com leitura mais rápida de remetente, assunto e próxima ação."
        actions={
          todasAsMensagens.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <span className="admin-chip">{totalNaoLidas} não lidas</span>
              <span className="admin-chip">{totalLidas} lidas</span>
            </div>
          ) : undefined
        }
      />

      {todasAsMensagens.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status de leitura">
          {FILTERS.map((filter) => {
            const href = filter.value === 'todos' ? '/admin/mensagens' : `/admin/mensagens?status=${filter.value}`
            const active = status === filter.value

            return (
              <Link
                key={filter.value}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[rgba(244,184,96,0.22)] bg-[rgba(244,184,96,0.14)] text-[var(--color-primary)]'
                    : 'border-white/10 bg-white/5 text-[var(--color-text-muted)] hover:bg-white/10 hover:text-[var(--color-text-main)]'
                }`}
              >
                {filter.label}
              </Link>
            )
          })}
        </div>
      )}

      {todasAsMensagens.length === 0 ? (
        <EmptyState />
      ) : mensagens.length === 0 ? (
        <AdminFilteredEmptyState
          title="Nenhuma mensagem com esse status."
          description="Selecione outro filtro para ver as demais mensagens."
        />
      ) : (
        <div className="grid gap-4">
          {mensagens.map((mensagem) => {
            const hasEmail = isValidEmailAddress(mensagem.email)

            return (
              <AdminAttentionCard key={mensagem.id} read={mensagem.lida} testId="admin-message-row">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--color-text-main)]">{mensagem.nome}</h2>
                      <ReadStatusBadge lida={mensagem.lida} readLabel="Lida" unreadLabel="Não lida" />
                    </div>

                    <p className="mt-1 text-sm font-medium text-[var(--color-primary)]">
                      {mensagem.assunto}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-[var(--color-text-muted)]">
                      <span>{mensagem.email}</span>
                      <span aria-hidden="true">•</span>
                      <time dateTime={mensagem.created_at}>
                        {formatContactDateBR(mensagem.created_at)}
                      </time>
                    </div>

                    <AdminMessageBox message={mensagem.mensagem} />
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-xs lg:justify-end">
                    <SendContactReplyEmailButton
                      id={mensagem.id}
                      disabled={!hasEmail}
                    />

                    {!mensagem.lida ? (
                      <MarkMessageAsReadButton id={mensagem.id} />
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">
                        Já lida
                      </span>
                    )}
                  </div>
                </div>
              </AdminAttentionCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
