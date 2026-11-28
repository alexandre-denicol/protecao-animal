'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { FOCO_PADRAO, focoParaObjectPosition } from '@/lib/animal-format'

// Proporções reais das áreas onde a foto aparece no site (mesmas classes de
// AnimalCard e AnimalGallery). Se uma delas mudar lá, atualize aqui.
const PREVIEWS = [
  { label: 'Card — celular', ratio: 4 / 3 },
  { label: 'Card — desktop', ratio: 4 / 4.2 },
  { label: 'Galeria — celular', ratio: 3 / 2 },
  { label: 'Galeria — desktop', ratio: 5 / 4 },
] as const

const TOLERANCIA = 1.01
const PASSO_TECLADO = 2
const PASSO_TECLADO_GRANDE = 10

interface Props {
  src: string
  alt: string
  initialX: number
  initialY: number
  onApply: (x: number, y: number) => void
  onCancel: () => void
}

function limitar(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)))
}

/** Proporção da foto cabe sem folga na caixa `ratio`? (sem eixo para deslocar) */
function podeDeslocarX(photoRatio: number, boxRatio: number): boolean {
  return photoRatio > boxRatio * TOLERANCIA
}

function podeDeslocarY(photoRatio: number, boxRatio: number): boolean {
  return photoRatio < boxRatio / TOLERANCIA
}

export default function PhotoFramingEditor({ src, alt, initialX, initialY, onApply, onCancel }: Props) {
  const [x, setX] = useState(initialX)
  const [y, setY] = useState(initialY)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null)

  const photoRatio = natural ? natural.w / natural.h : null

  // A caixa de arraste usa a proporção que mais "corta" a foto, onde o
  // deslocamento é mais perceptível.
  const dragBoxRatio =
    photoRatio === null
      ? 4 / 3
      : PREVIEWS.reduce((best, p) =>
          Math.abs(Math.log(photoRatio / p.ratio)) > Math.abs(Math.log(photoRatio / best.ratio)) ? p : best,
        ).ratio

  const canMoveX = photoRatio !== null && podeDeslocarX(photoRatio, dragBoxRatio)
  const canMoveY = photoRatio !== null && podeDeslocarY(photoRatio, dragBoxRatio)
  const canMove = canMoveX || canMoveY

  // Foco no editor ao abrir; devolve o foco ao botão de origem ao fechar.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    boxRef.current?.focus()
    return () => previouslyFocused?.focus?.()
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCancel()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  // Excedente (px) da imagem renderizada com object-cover em relação à caixa.
  function overflowPx(): { ex: number; ey: number } | null {
    const box = boxRef.current
    if (!box || !natural) return null
    const bw = box.clientWidth
    const bh = box.clientHeight
    const scale = Math.max(bw / natural.w, bh / natural.h)
    return { ex: natural.w * scale - bw, ey: natural.h * scale - bh }
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!canMove) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { px: event.clientX, py: event.clientY, x, y }
    setDragging(true)
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = dragRef.current
    const overflow = overflowPx()
    if (!start || !overflow) return

    // Arrastar a foto para a direita revela mais do lado esquerdo (x diminui).
    if (overflow.ex > 0.5) {
      setX(limitar(start.x - ((event.clientX - start.px) / overflow.ex) * 100))
    }
    if (overflow.ey > 0.5) {
      setY(limitar(start.y - ((event.clientY - start.py) / overflow.ey) * 100))
    }
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    setDragging(false)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? PASSO_TECLADO_GRANDE : PASSO_TECLADO
    // As setas movem a foto no sentido indicado, como no arraste.
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }
    const move = moves[event.key]
    if (!move) return

    event.preventDefault()
    if (canMoveX && move[0] !== 0) setX((current) => limitar(current + move[0]))
    if (canMoveY && move[1] !== 0) setY((current) => limitar(current + move[1]))
  }

  const objectPosition = focoParaObjectPosition(x, y)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-framing-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />

      <div className="admin-panel relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6">
        <h2
          id="photo-framing-title"
          className="text-xl font-semibold tracking-[-0.04em] text-[var(--color-text-main)]"
        >
          Ajustar enquadramento
        </h2>
        <p id="photo-framing-help" className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
          Arraste a foto para escolher a parte que aparece. No teclado, use as setas (Shift move mais rápido).
          A mesma posição vale para desktop e celular.
        </p>

        {natural && !(canMoveX && canMoveY) && (
          <p
            role="status"
            data-testid="photo-framing-limit"
            className="mt-3 rounded-lg border border-[rgba(244,184,96,0.2)] bg-[rgba(244,184,96,0.08)] px-3 py-2 text-sm text-[var(--color-text-main)]"
          >
            {canMove
              ? `Pela proporção desta foto, só é possível deslocá-la na ${canMoveX ? 'horizontal' : 'vertical'}.`
              : 'Esta foto tem a mesma proporção das áreas de exibição, então não há como deslocá-la.'}
          </p>
        )}

        <div className="mt-4 flex justify-center">
          <div
            ref={boxRef}
            role="group"
            aria-label="Área de enquadramento da foto"
            aria-describedby="photo-framing-help"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            data-testid="photo-framing-box"
            style={{ aspectRatio: String(dragBoxRatio), touchAction: 'none' }}
            className={`relative w-full max-w-sm select-none overflow-hidden rounded-xl bg-[rgba(255,255,255,0.04)] ring-1 ring-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
              canMove ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            <Image
              src={src}
              alt={alt}
              fill
              draggable={false}
              onLoad={(event) =>
                setNatural({
                  w: event.currentTarget.naturalWidth,
                  h: event.currentTarget.naturalHeight,
                })
              }
              className="pointer-events-none object-cover"
              style={{ objectPosition }}
              sizes="384px"
            />
          </div>
        </div>

        <p className="mt-2 text-center text-xs text-[var(--color-text-muted)]" data-testid="photo-framing-position">
          Horizontal {x}% · Vertical {y}%
        </p>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
            Como vai aparecer
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PREVIEWS.map((preview) => (
              <li key={preview.label}>
                <div
                  style={{ aspectRatio: String(preview.ratio) }}
                  className="relative overflow-hidden rounded-lg bg-[rgba(255,255,255,0.04)] ring-1 ring-white/10"
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover"
                    style={{ objectPosition }}
                    sizes="160px"
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{preview.label}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => {
              setX(FOCO_PADRAO)
              setY(FOCO_PADRAO)
            }}
            disabled={x === FOCO_PADRAO && y === FOCO_PADRAO}
            className="admin-button-muted disabled:opacity-50"
          >
            Centralizar
          </button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" onClick={onCancel} className="admin-button-muted">
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onApply(x, y)}
              className="inline-flex items-center justify-center rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-[#1f1406] transition-colors hover:bg-[var(--color-primary-hover)] focus:outline-2 focus:outline-[var(--color-primary)] focus:outline-offset-2"
            >
              Aplicar enquadramento
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
