import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { nomeDisplay } from '@/lib/animal-format'
import { formatContactDateBR, formatPhoneBR, isValidEmailAddress } from '@/lib/membership'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/roles'
import { buildWhatsAppUrl } from '@/lib/whatsapp'
import type { AdoptionInterest } from '@/types'
import AdminAttentionCard from '@/components/admin/AdminAttentionCard'
import AdminEmptyState from '@/components/admin/AdminEmptyState'
import AdminFilteredEmptyState from '@/components/admin/AdminFilteredEmptyState'
import AdminMessageBox from '@/components/admin/AdminMessageBox'
import AdminSectionHeading from '@/components/admin/AdminSectionHeading'
import ReadStatusBadge from '@/components/admin/ReadStatusBadge'
import MarkInterestAsReadButton from './MarkInterestAsReadButton'
import SendInterestReplyEmailButton from './SendInterestReplyEmailButton'

export const metadata: Metadata = { title: 'Interesses em adoção — Amiga Miau Admin' }

interface InteresseComAnimal extends AdoptionInterest {
  animals: { nome: string | null } | { nome: string | null }[] | null
}

interface PageProps {
  searchParams: Promise<{ status?: string }>
}

const FILTERS = [
  { label: 'Todos', value: 'todos' },
  { label: 'Não lidos', value: 'nao_lidos' },
  { label: 'Lidos', value: 'lidos' },
] as const

type FilterValue = (typeof FILTERS)[number]['value']

/** Distingue "o animal foi removido" (relação ausente) de "o animal ainda não tem nome" (relação existe, nome é null). */
function animalNome(interesse: InteresseComAnimal): string {
  const relacao = Array.isArray(interesse.animals) ? interesse.animals[0] : interesse.animals

  if (!relacao) return 'Animal removido'

  return nomeDisplay(relacao.nome)
}

function buildInterestWhatsAppUrl(interesse: InteresseComAnimal): string | null {
  if (!interesse.telefone) return null

  return buildWhatsAppUrl(
    interesse.telefone,
    `Olá, ${interesse.nome}! Recebemos seu interesse em adotar ${animalNome(interesse)}. Vamos conversar?`
  )
}

function EmptyState() {
  return (
    <AdminEmptyState
      title="Nenhum interesse registrado ainda"
      description="Quando alguém demonstrar interesse em adotar um animal, esse contato vai aparecer aqui pronto para triagem."
    />
  )
}

export default async function InteressesPage({ searchParams }: PageProps) {
  const profile = await getUserProfile()

  if (!profile) redirect('/admin/login')

  const { status: statusParam } = await searchParams
  const status: FilterValue =
    statusParam === 'nao_lidos' || statusParam === 'lidos' ? statusParam : 'todos'

  const supabase = await createClient()

  let query = supabase
    .from('adoption_interests')
    .select('id, nome, email, telefone, mensagem, lida, created_at, animal_id, animals(nome)')
    .order('lida', { ascending: true })
    .order('created_at', { ascending: false })

  if (profile.role === 'editor') {
    const { data: meusAnimais } = await supabase
      .from('animals')
      .select('id')
      .eq('created_by', profile.id)

    const ids = ((meusAnimais ?? []) as { id: string }[]).map((animal) => animal.id)

    if (ids.length === 0) {
      return (
        <div className="admin-page">
          <AdminSectionHeading
            eyebrow="Adoção"
            title="Interesses em adoção"
            description="Apenas interesses nos animais que você cadastrou."
          />
          <EmptyState />
        </div>
      )
    }

    query = query.in('animal_id', ids)
  }

  const { data, error } = await query
  // Escopo (edição/role) já aplicado na query acima — o filtro de status abaixo
  // apenas reduz o que o usuário já poderia ver, nunca amplia.
  const todosOsInteresses: InteresseComAnimal[] = error
    ? []
    : ((data ?? []) as unknown as InteresseComAnimal[])

  const interesses =
    status === 'nao_lidos'
      ? todosOsInteresses.filter((interesse) => !interesse.lida)
      : status === 'lidos'
        ? todosOsInteresses.filter((interesse) => interesse.lida)
        : todosOsInteresses

  const totalNaoLidos = todosOsInteresses.filter((interesse) => !interesse.lida).length
  const totalLidos = todosOsInteresses.length - totalNaoLidos
  const canMarkAsRead = profile.role === 'admin' || profile.role === 'viewer'

  return (
    <div className="admin-page" data-testid="admin-interests-page">
      <AdminSectionHeading
        eyebrow="Adoção"
        title="Interesses em adoção"
        description={
          profile.role === 'editor'
            ? 'Apenas interesses nos animais que você cadastrou.'
            : 'Acompanhe os pedidos enviados pelo site e priorize quem precisa de retorno.'
        }
        actions={
          todosOsInteresses.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <span className="admin-chip">{totalNaoLidos} não lidos</span>
              <span className="admin-chip">{totalLidos} lidos</span>
            </div>
          ) : undefined
        }
      />

      {todosOsInteresses.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status de leitura">
          {FILTERS.map((filter) => {
            const href = filter.value === 'todos' ? '/admin/interesses' : `/admin/interesses?status=${filter.value}`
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

      {todosOsInteresses.length === 0 ? (
        <EmptyState />
      ) : interesses.length === 0 ? (
        <AdminFilteredEmptyState
          title="Nenhum interesse com esse status."
          description="Selecione outro filtro para ver os demais contatos."
        />
      ) : (
        <div className="grid gap-4">
          {interesses.map((interesse) => {
            const whatsappUrl = buildInterestWhatsAppUrl(interesse)
            const hasEmail = isValidEmailAddress(interesse.email)

            return (
              <AdminAttentionCard key={interesse.id} read={interesse.lida} testId="admin-interest-row">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--color-text-main)]">
                        {interesse.nome}
                      </h2>
                      <ReadStatusBadge lida={interesse.lida} readLabel="Lida" unreadLabel="Não lida" />
                    </div>

                    <p className="mt-1 text-sm font-medium text-[var(--color-primary)]">
                      Interesse em {animalNome(interesse)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-[var(--color-text-muted)]">
                      <span>{interesse.email}</span>
                      <span aria-hidden="true">•</span>
                      <span>
                        {interesse.telefone ? formatPhoneBR(interesse.telefone) : 'Telefone não informado'}
                      </span>
                      <span aria-hidden="true">•</span>
                      <time dateTime={interesse.created_at}>
                        {formatContactDateBR(interesse.created_at)}
                      </time>
                    </div>

                    <AdminMessageBox message={interesse.mensagem} />
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-xs lg:justify-end">
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-button-secondary"
                      >
                        WhatsApp
                      </a>
                    )}

                    <SendInterestReplyEmailButton
                      id={interesse.id}
                      disabled={!hasEmail}
                    />

                    {interesse.lida ? (
                      <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">
                        Já lida
                      </span>
                    ) : canMarkAsRead ? (
                      <MarkInterestAsReadButton id={interesse.id} />
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">
                        Aguardando triagem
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
