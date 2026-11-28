'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Member } from '@/types'
import { registerMemberPaymentDetailedAction } from '../../membros/actions'

interface ToastState {
  type: 'success' | 'error'
  message: string
}

const PAYMENT_METHODS = [
  { value: 'pix', label: 'PIX' },
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'transferencia', label: 'Transferência' },
  { value: 'outro', label: 'Outro' },
] as const

function todayIso(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function currentCompetenceMonth(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')

  return `${year}-${month}`
}

function clearField(form: HTMLFormElement, name: string) {
  const field = form.elements.namedItem(name)

  if (field instanceof HTMLInputElement) {
    field.value = ''
  }
}

export default function PaymentRegisterForm({ members }: { members: Member[] }) {
  const router = useRouter()
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isPending, startTransition] = useTransition()
  // Guarda síncrona contra duplo-clique/duplo-submit — isPending só reflete
  // o estado após um novo render, insuficiente sozinho para evitar dois
  // pagamentos duplicados de cliques muito rápidos.
  const submittingRef = useRef(false)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isPending || submittingRef.current) return
    submittingRef.current = true

    const form = event.currentTarget
    const formData = new FormData(form)

    setToast(null)

    startTransition(async () => {
      const result = await registerMemberPaymentDetailedAction(formData)
      submittingRef.current = false

      if (result.error) {
        setToast({ type: 'error', message: result.error })
        return
      }

      setToast({ type: 'success', message: result.success || 'Pagamento registrado' })
      clearField(form, 'valor')
      clearField(form, 'observacoes')
      router.refresh()
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="admin-panel p-5"
    >
      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--color-text-main)]">Registrar pagamento</h2>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Cada pagamento fica no histórico do sócio.
        </p>
      </div>

      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`mb-4 rounded-lg border px-3 py-2 text-sm font-semibold ${
            toast.type === 'success'
              ? 'border-[rgba(113,211,205,0.24)] bg-[rgba(31,111,107,0.16)] text-[#8de0d9]'
              : 'border-[rgba(252,165,165,0.22)] bg-[rgba(248,113,113,0.12)] text-[#fca5a5]'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="member_id" className="admin-label">
            Sócio
          </label>
          <select
            id="member_id"
            name="member_id"
            required
            disabled={isPending}
            className="admin-select disabled:opacity-60"
          >
            <option value="">Selecione</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="valor" className="admin-label">
            Valor
          </label>
          <input
            id="valor"
            name="valor"
            type="text"
            inputMode="decimal"
            required
            disabled={isPending}
            placeholder="Ex: 20,00"
            className="admin-input disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="metodo" className="admin-label">
            Método
          </label>
          <select
            id="metodo"
            name="metodo"
            required
            disabled={isPending}
            defaultValue="pix"
            className="admin-select disabled:opacity-60"
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pago_em" className="admin-label">
            Pago em
          </label>
          <input
            id="pago_em"
            name="pago_em"
            type="date"
            required
            disabled={isPending}
            defaultValue={todayIso()}
            className="admin-input disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="competencia_mes" className="admin-label">
            Competência
          </label>
          <input
            id="competencia_mes"
            name="competencia_mes"
            type="month"
            required
            disabled={isPending}
            defaultValue={currentCompetenceMonth()}
            className="admin-input disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="observacoes" className="admin-label">
            Observações
          </label>
          <input
            id="observacoes"
            name="observacoes"
            type="text"
            disabled={isPending}
            placeholder="Opcional"
            className="admin-input disabled:opacity-60"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-[var(--color-text-muted)]">
          O formulário mantém sócio, método e competência após salvar para acelerar lançamentos em sequência.
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-[#1f1406] transition-colors hover:bg-[var(--color-primary-hover)] focus:outline-2 focus:outline-[var(--color-primary)] focus:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? 'Salvando...' : 'Registrar pagamento'}
        </button>
      </div>
    </form>
  )
}
