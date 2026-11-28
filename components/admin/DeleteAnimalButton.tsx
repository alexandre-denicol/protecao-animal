'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { excluirAnimalAction } from '@/app/admin/(protected)/animais/actions'
import { nomeDisplay } from '@/lib/animal-format'
import ConfirmActionModal from '@/app/admin/(protected)/membros/ConfirmActionModal'

interface Props {
  id: string
  nome: string | null
}

export default function DeleteAnimalButton({ id, nome }: Props) {
  const [isPending, startTransition] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const submittingRef = useRef(false)
  const router = useRouter()

  function handleConfirm() {
    if (submittingRef.current) return
    submittingRef.current = true

    startTransition(async () => {
      const result = await excluirAnimalAction(id)
      submittingRef.current = false
      setConfirmOpen(false)
      if (result.error) {
        alert(result.error)
      } else {
        router.refresh()
      }
    })
  }

  return (
    <>
      {confirmOpen && (
        <ConfirmActionModal
          title={`Excluir "${nomeDisplay(nome)}"?`}
          description="Todas as fotos serão removidas. Esta ação não pode ser desfeita."
          confirmLabel="Excluir"
          confirmClassName="bg-red-600 text-white hover:bg-red-700"
          isLoading={isPending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirm}
        />
      )}
      <button
        disabled={isPending}
        onClick={() => setConfirmOpen(true)}
        className="rounded-lg border border-[rgba(252,165,165,0.22)] px-3 py-1.5 text-xs font-semibold text-[#fca5a5] transition-colors hover:bg-[rgba(248,113,113,0.12)] focus:outline-2 focus:outline-[#fca5a5] focus:outline-offset-2 disabled:opacity-50"
      >
        {isPending ? 'Excluindo…' : 'Excluir'}
      </button>
    </>
  )
}
