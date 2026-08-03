'use client'

import { useState, useTransition } from 'react'
import type { Weekday } from '@prisma/client'

import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { AmountField } from '@/components/ui/AmountField'
import { WeekdayPicker } from '@/components/ui/WeekdayPicker'
import { enrollStudentAction } from '@/lib/actions/enrollments'
import { suggestedAmount } from '@/lib/domain/enrollment'
import { formatWeekdayList } from '@/lib/weekday-labels'
import type { PriceTier } from '@/lib/domain/class'

/**
 * =============================================================================
 * MATRÍCULA — US-09, INV-01, RN-73, RN-83
 * =============================================================================
 *
 * A tela que resolve o pedido central do cliente:
 *
 *   *"Joãozinho pode se matricular na turma intermediária só na terça, só na
 *   quinta, ou nos dois dias."*
 *
 * Duas decisões de desenho merecem leitura antes de qualquer alteração.
 *
 * ---------------------------------------------------------------------------
 * 1. A TURMA É ESCOLHIDA ANTES DOS DIAS
 * ---------------------------------------------------------------------------
 * Sem turma escolhida não há dias na tela. Assim que ela é escolhida, o
 * seletor passa a mostrar **apenas os dias daquela turma**.
 *
 * O dono não consegue marcar sexta-feira numa turma de terça e quinta: a
 * sexta não está lá. O erro deixa de ser possível em vez de ser recusado
 * depois (INV-01).
 *
 * ---------------------------------------------------------------------------
 * 2. CONFLITO DE HORÁRIO AVISA, NÃO BLOQUEIA (RN-83)
 * ---------------------------------------------------------------------------
 * A ação devolve o conflito como **sucesso** com carga informativa. Nada deu
 * errado — o dono precisa decidir, e ele sabe coisas que o sistema não sabe:
 * treino extra, reposição, quadra diferente.
 *
 * O envio de confirmação reaproveita os mesmos dados, com uma bandeira a
 * mais. Não há segundo formulário a preencher.
 * =============================================================================
 */

export interface EnrollableClass {
  readonly id: string
  readonly name: string
  readonly schedule: string
  readonly days: readonly Weekday[]
  readonly prices: readonly PriceTier[]
}

interface EnrollmentModalProps {
  readonly open: boolean
  readonly student: { readonly id: string; readonly name: string }
  readonly classes: readonly EnrollableClass[]
  readonly onClose: () => void
  readonly onEnrolled: () => void
}

interface Conflict {
  readonly className: string
  readonly days: readonly Weekday[]
}

export function EnrollmentModal({
  open,
  student,
  classes,
  onClose,
  onEnrolled,
}: EnrollmentModalProps) {
  const [classId, setClassId] = useState('')
  const [days, setDays] = useState<readonly Weekday[]>([])
  const [conflicts, setConflicts] = useState<readonly Conflict[] | null>(null)
  const [pendingForm, setPendingForm] = useState<FormData | null>(null)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const chosen = classes.find((item) => item.id === classId)

  // A sugestão vem da tabela da turma para a quantidade de dias marcada.
  // `null` significa que a turma não tem preço para essa quantidade — a
  // tabela está incompleta, e o campo fica em branco em vez de mostrar zero.
  const suggestion =
    chosen === undefined || days.length === 0
      ? null
      : suggestedAmount(chosen.prices, days)

  function reset() {
    setClassId('')
    setDays([])
    setConflicts(null)
    setPendingForm(null)
    setError(undefined)
  }

  function close() {
    reset()
    onClose()
  }

  function submit(formData: FormData) {
    setError(undefined)

    startTransition(async () => {
      const result = await enrollStudentAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      // Sucesso com aviso: a matrícula ainda não foi gravada.
      if ('kind' in result.data && result.data.kind === 'SCHEDULE_CONFLICT') {
        setConflicts(result.data.conflicts)
        setPendingForm(formData)
        return
      }

      reset()
      onEnrolled()
    })
  }

  function confirmDespiteConflict() {
    if (pendingForm === null) return
    pendingForm.set('confirmScheduleConflict', 'true')
    setConflicts(null)
    submit(pendingForm)
  }

  return (
    <Modal
      open={open}
      title={`Matricular ${student.name}`}
      onClose={close}
      data-testid="enrollment-modal"
    >
      {conflicts !== null ? (
        /* ---- Confirmação de conflito (RN-83) ---- */
        <div className="flex flex-col gap-4" data-testid="enrollment-modal-conflict">
          <p className="text-on-surface">
            <strong>{student.name}</strong> já treina em outro horário nos mesmos dias:
          </p>

          <ul className="flex flex-col gap-2">
            {conflicts.map((conflict) => (
              <li
                key={conflict.className}
                className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm text-on-surface"
              >
                <strong>{conflict.className}</strong>
                <br />
                {formatWeekdayList(conflict.days)}
              </li>
            ))}
          </ul>

          <p className="text-sm text-on-surface-muted">
            Pode ser proposital — treino extra, reposição, outra quadra. Se estiver certo, confirme.
          </p>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              fullWidth
              onClick={() => setConflicts(null)}
              data-testid="enrollment-modal-conflict-cancel-button"
            >
              Revisar
            </Button>
            <Button
              type="button"
              variant="accent"
              fullWidth
              disabled={isPending}
              onClick={confirmDespiteConflict}
              data-testid="enrollment-modal-conflict-confirm-button"
            >
              {isPending ? 'Salvando…' : 'Matricular assim mesmo'}
            </Button>
          </div>
        </div>
      ) : (
        <ActionForm action={submit} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="studentId" value={student.id} />
          {/* Falso por padrão: um formulário nunca pula o aviso da RN-83. */}
          <input type="hidden" name="confirmScheduleConflict" value="false" />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="enrollment-class" className="text-sm font-medium text-on-surface">
              Turma
            </label>
            <select
              id="enrollment-class"
              name="classId"
              value={classId}
              onChange={(event) => {
                setClassId(event.target.value)
                // Os dias pertencem à turma anterior — mantê-los produziria
                // uma seleção inválida invisível para o dono.
                setDays([])
              }}
              required
              disabled={isPending}
              className="min-h-touch w-full rounded-lg border border-border-strong bg-surface px-3 text-base text-on-surface"
              data-testid="enrollment-modal-class-select"
            >
              <option value="">Escolha a turma</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.schedule}
                </option>
              ))}
            </select>
          </div>

          {chosen !== undefined && (
            <>
              {/*
                `available` recebe os dias da turma: os demais não são
                renderizados. Ver o cabeçalho do WeekdayPicker.
              */}
              <WeekdayPicker
                name="days"
                legend="Dias de treino"
                available={chosen.days}
                onChange={setDays}
                disabled={isPending}
                hint={`Esta turma treina em ${formatWeekdayList(chosen.days)}.`}
                data-testid="enrollment-modal-days"
              />

              <AmountField
                key={`${classId}-${days.length}`}
                name="monthlyAmount"
                label="Mensalidade"
                defaultValue={suggestion ?? undefined}
                suggestionSource={suggestion === null ? undefined : 'tabela da turma'}
                required
                disabled={isPending}
                data-testid="enrollment-modal-amount"
              />

              {suggestion === null && days.length > 0 && (
                <p className="text-sm text-on-surface-muted" data-testid="enrollment-modal-no-price">
                  Esta turma ainda não tem valor cadastrado para {days.length}{' '}
                  {days.length === 1 ? 'dia' : 'dias'} por semana. Informe o valor combinado.
                </p>
              )}

              <Field
                label="Dia de vencimento"
                name="dueDay"
                type="number"
                inputMode="numeric"
                min={1}
                max={28}
                defaultValue={10}
                required
                disabled={isPending}
                hint="De 1 a 28, para existir em todos os meses."
                data-testid="enrollment-modal-dueday-input"
              />

              <Field
                label="Início da matrícula"
                name="startedAt"
                type="date"
                defaultValue={todayInput()}
                required
                disabled={isPending}
                data-testid="enrollment-modal-startedat-input"
              />
            </>
          )}

          {error !== undefined && (
            <p role="alert" className="text-sm font-medium text-danger" data-testid="enrollment-modal-error">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="accent"
            fullWidth
            disabled={isPending || chosen === undefined || days.length === 0}
            data-testid="enrollment-modal-submit-button"
          >
            {isPending ? 'Salvando…' : 'Matricular'}
          </Button>
        </ActionForm>
      )}
    </Modal>
  )
}

function todayInput(): string {
  const now = new Date()
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

