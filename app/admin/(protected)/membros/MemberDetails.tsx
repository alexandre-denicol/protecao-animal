'use client'

import { useRef, useState } from 'react'
import {
  contactChannelLabel,
  contactTypeLabel,
  formatContactDateBR,
  formatCurrencyBR,
  formatDateBR,
  formatPaymentMethod,
} from '@/lib/membership'
import type {
  Member,
  MemberContactHistory,
  MemberPayment,
  MemberContactType,
  MemberStatus,
} from '@/types'

function LoadingDot() {
  return (
    <span
      aria-hidden="true"
      className="block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  )
}

function ActionButton({
  children,
  disabled,
  isLoading,
  loadingText,
  className,
  onClick,
  describedBy,
}: {
  children: React.ReactNode
  disabled: boolean
  isLoading: boolean
  loadingText: string
  className: string
  onClick: () => void
  describedBy?: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-describedby={describedBy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors focus:outline-2 focus:outline-primary-300 focus:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {isLoading && <LoadingDot />}
      {isLoading ? loadingText : children}
    </button>
  )
}

export default function MemberDetails({
  member,
  contacts,
  payments,
  hasEmail,
  welcomeWhatsAppUrl,
  chargeWhatsAppUrl,
  isBusy,
  pendingAction,
  onSendWelcomeEmail,
  onSendChargeEmail,
  onRegisterWhatsAppContact,
  onRegisterPayment,
  onStatusChange,
  onPaymentSubmit,
}: {
  member: Member
  contacts: MemberContactHistory[]
  payments: MemberPayment[]
  hasEmail: boolean
  welcomeWhatsAppUrl: string | null
  chargeWhatsAppUrl: string | null
  isBusy: boolean
  pendingAction: string | null
  onSendWelcomeEmail: () => void
  onSendChargeEmail: () => void
  onRegisterWhatsAppContact: (
    type: Extract<MemberContactType, 'boas_vindas' | 'cobranca'>
  ) => void
  onRegisterPayment: () => void
  onStatusChange: (status: Extract<MemberStatus, 'ativo' | 'inadimplente' | 'cancelado'>) => void
  onPaymentSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<boolean>
}) {
  const recentContacts = contacts.slice(0, 3)
  const recentPayments = payments.slice(0, 5)

  // Rastreamento local e simples de edições não salvas no formulário
  // "Atualizar dados": só existe para impedir a confusão identificada na
  // auditoria (editar um campo e clicar em "Registrar pagamento" não salva
  // esse campo — os dois botões acionam operações de backend independentes).
  const [isDirty, setIsDirty] = useState(false)
  // Versão das edições: uma resposta de sucesso só limpa o estado sujo se o
  // usuário não tiver editado nada depois do envio.
  const editVersionRef = useRef(0)
  const markDirty = () => {
    editVersionRef.current += 1
    setIsDirty(true)
  }

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    const versionAtSubmit = editVersionRef.current
    const saved = await onPaymentSubmit(event)

    if (saved && editVersionRef.current === versionAtSubmit) {
      setIsDirty(false)
    }
  }

  return (
    <div className="border-t border-white/10 bg-[rgba(255,255,255,0.03)] px-4 py-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="grid gap-4">
          <div className="admin-panel-muted p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Observações do cadastro
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-main)]">
              {member.observacoes || 'Sem observações adicionais.'}
            </p>
          </div>

          <div className="admin-panel-muted p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Últimos contatos
            </p>
            {recentContacts.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                Nenhum contato registrado ainda.
              </p>
            ) : (
              <div className="mt-3 grid gap-2">
                {recentContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex flex-col gap-0.5 text-xs text-[var(--color-text-muted)] sm:flex-row sm:items-center sm:gap-2"
                  >
                    <span className="font-bold text-[var(--color-text-main)]">
                      {contactChannelLabel(contact.canal)}
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">•</span>
                    <span>{contactTypeLabel(contact.tipo)}</span>
                    <span className="hidden sm:inline" aria-hidden="true">•</span>
                    <time dateTime={contact.created_at}>
                      {formatContactDateBR(contact.created_at)}
                    </time>
                    <span className="hidden sm:inline" aria-hidden="true">•</span>
                    <span className="truncate">{contact.destinatario}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-4">
          <div className="admin-panel-muted p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Comunicação
            </p>
            <div className="flex flex-wrap gap-2">
              {welcomeWhatsAppUrl ? (
                <a
                  href={welcomeWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-button-secondary px-3 py-2 text-sm"
                >
                  WhatsApp boas-vindas
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="admin-button-muted px-3 py-2 text-sm opacity-50"
                >
                  WhatsApp indisponível
                </button>
              )}

              <ActionButton
                disabled={isBusy || !hasEmail}
                isLoading={pendingAction === 'email:boas_vindas'}
                loadingText="Enviando..."
                onClick={onSendWelcomeEmail}
                className={
                  hasEmail
                    ? 'border border-white/10 bg-white/5 text-[var(--color-text-main)] hover:bg-white/10'
                    : 'border border-white/10 bg-white/5 text-[var(--color-text-muted)]'
                }
              >
                {hasEmail ? 'Email boas-vindas' : 'Email não disponível'}
              </ActionButton>

              <ActionButton
                disabled={isBusy || !chargeWhatsAppUrl}
                isLoading={pendingAction === 'whatsapp:cobranca'}
                loadingText="Registrando..."
                onClick={() => onRegisterWhatsAppContact('cobranca')}
                className="border border-[rgba(244,184,96,0.2)] bg-[rgba(244,184,96,0.12)] text-[var(--color-primary)] hover:bg-[rgba(244,184,96,0.18)]"
              >
                Registrar cobrança
              </ActionButton>

              <ActionButton
                disabled={isBusy || !welcomeWhatsAppUrl}
                isLoading={pendingAction === 'whatsapp:boas_vindas'}
                loadingText="Registrando..."
                onClick={() => onRegisterWhatsAppContact('boas_vindas')}
                className="border border-[rgba(113,211,205,0.24)] bg-[rgba(31,111,107,0.16)] text-[#8de0d9] hover:bg-[rgba(31,111,107,0.22)]"
              >
                Registrar boas-vindas
              </ActionButton>

              <ActionButton
                disabled={isBusy || !hasEmail}
                isLoading={pendingAction === 'email:cobranca'}
                loadingText="Enviando..."
                onClick={onSendChargeEmail}
                className={
                  hasEmail
                    ? 'border border-white/10 bg-white/5 text-[var(--color-text-main)] hover:bg-white/10'
                    : 'border border-white/10 bg-white/5 text-[var(--color-text-muted)]'
                }
              >
                {hasEmail ? 'Email cobrança' : 'Email não disponível'}
              </ActionButton>
            </div>
          </div>

          <div className="admin-panel-muted p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              <ActionButton
                disabled={isBusy}
                isLoading={pendingAction === 'status:ativo'}
                loadingText="Salvando..."
                onClick={() => onStatusChange('ativo')}
                className="border border-[rgba(113,211,205,0.24)] bg-[rgba(31,111,107,0.16)] text-[#8de0d9] hover:bg-[rgba(31,111,107,0.22)]"
              >
                Ativar
              </ActionButton>
              <ActionButton
                disabled={isBusy}
                isLoading={pendingAction === 'status:inadimplente'}
                loadingText="Salvando..."
                onClick={() => onStatusChange('inadimplente')}
                className="border border-[rgba(252,165,165,0.22)] bg-[rgba(248,113,113,0.12)] text-[#fca5a5] hover:bg-[rgba(248,113,113,0.18)]"
              >
                Marcar inadimplente
              </ActionButton>
              <ActionButton
                disabled={isBusy}
                isLoading={pendingAction === 'status:cancelado'}
                loadingText="Salvando..."
                onClick={() => onStatusChange('cancelado')}
                className="border border-white/10 bg-white/5 text-[var(--color-text-main)] hover:bg-white/10"
              >
                Cancelar
              </ActionButton>
            </div>
          </div>

          <div className="admin-panel-muted p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Financeiro
            </p>

            {/* Ação 1 de 2: registra um pagamento no histórico, usando os
                dados já salvos do sócio — nunca os campos do formulário
                abaixo, mesmo que tenham sido editados nesta tela. */}
            <div className="flex flex-col gap-2 rounded-xl border border-[rgba(244,184,96,0.2)] bg-[rgba(244,184,96,0.08)] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--color-text-main)]">
                  Registrar pagamento
                </p>
                <p id={`registrar-pagamento-help-${member.id}`} className="admin-help mt-0.5">
                  Cria um novo pagamento no histórico usando o valor mensal e a data já salvos — não envia as edições do formulário abaixo.
                </p>
                {isDirty && (
                  <p
                    id={`registrar-pagamento-dirty-${member.id}`}
                    role="status"
                    className="mt-1.5 text-xs font-semibold text-[var(--color-primary)]"
                  >
                    Há alterações não salvas abaixo. Salve com &quot;Atualizar dados&quot; antes, se quiser que o pagamento reflita os novos valores.
                  </p>
                )}
              </div>
              <ActionButton
                disabled={isBusy || isDirty}
                isLoading={pendingAction === 'payment:register'}
                loadingText="Registrando..."
                onClick={onRegisterPayment}
                describedBy={
                  isDirty
                    ? `registrar-pagamento-dirty-${member.id}`
                    : `registrar-pagamento-help-${member.id}`
                }
                className="shrink-0 bg-[var(--color-primary)] text-[#1f1406] hover:bg-[var(--color-primary-hover)]"
              >
                Registrar pagamento
              </ActionButton>
            </div>

            {/* Ação 2 de 2: apenas atualiza os campos cadastrais abaixo —
                não cria um registro de pagamento. */}
            <p className="admin-help mt-4">
              Os campos abaixo atualizam os dados cadastrais do sócio. Isso não registra um pagamento novo.
            </p>

            <form
              onSubmit={handleFormSubmit}
              className="mt-2 grid gap-3 md:grid-cols-4"
            >
              <input type="hidden" name="id" value={member.id} />
              <div>
                <label
                  htmlFor={`valor-${member.id}`}
                  className="mb-1 block text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]"
                >
                  Valor mensal
                </label>
                <input
                  id={`valor-${member.id}`}
                  name="valor_mensal"
                  type="text"
                  inputMode="decimal"
                  disabled={isBusy}
                  defaultValue={
                    member.valor_mensal === null
                      ? ''
                      : String(member.valor_mensal).replace('.', ',')
                  }
                  onChange={markDirty}
                  placeholder="Ex: 30,00"
                  className="admin-input disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div>
                <label
                  htmlFor={`ultimo-${member.id}`}
                  className="mb-1 block text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]"
                >
                  Último pagamento
                </label>
                <input
                  id={`ultimo-${member.id}`}
                  name="ultimo_pagamento_em"
                  type="date"
                  disabled={isBusy}
                  defaultValue={member.ultimo_pagamento_em ?? ''}
                  onChange={markDirty}
                  className="admin-input disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div>
                <label
                  htmlFor={`proximo-${member.id}`}
                  className="mb-1 block text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]"
                >
                  Próximo vencimento
                </label>
                <input
                  id={`proximo-${member.id}`}
                  name="proximo_vencimento_em"
                  type="date"
                  disabled={isBusy}
                  defaultValue={member.proximo_vencimento_em ?? ''}
                  onChange={markDirty}
                  className="admin-input disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="admin-button-muted w-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pendingAction === 'payment:update' && <LoadingDot />}
                  {pendingAction === 'payment:update' ? 'Atualizando...' : 'Atualizar dados'}
                </button>
              </div>
            </form>
          </div>

          <div className="admin-panel-muted p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
              Últimos pagamentos
            </p>
            {recentPayments.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                Nenhum pagamento registrado ainda.
              </p>
            ) : (
              <div className="mt-3 grid gap-2">
                {recentPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col gap-0.5 text-xs text-[var(--color-text-muted)] sm:flex-row sm:items-center sm:gap-2"
                  >
                    <span className="font-bold text-[var(--color-text-main)]">
                      {formatCurrencyBR(payment.valor)}
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">•</span>
                    <span>{formatPaymentMethod(payment.metodo)}</span>
                    <span className="hidden sm:inline" aria-hidden="true">•</span>
                    <time dateTime={payment.pago_em}>{formatDateBR(payment.pago_em)}</time>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
