'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { AmountField } from '@/components/ui/AmountField'
import { WeekdayPicker } from '@/components/ui/WeekdayPicker'
import { setClassPricesAction } from '@/lib/actions/classes'
import {
  changeEnrollmentAmountAction,
  changeEnrollmentDaysAction,
  endEnrollmentAction,
} from '@/lib/actions/enrollments'
import { amountInForce, hasPendingAmount } from '@/lib/domain/enrollment'
import { formatBRL } from '@/lib/domain/money'
import { priceFor } from '@/lib/domain/class'
import { WEEKDAY_LABEL, formatWeekdayList, sortWeekdays, weekdayToSlug } from '@/lib/weekday-labels'
import type { ClassDetail } from '@/lib/db/classes'
import type { EnrollmentDetail } from '@/lib/db/enrollments'

/**
 * =============================================================================
 * DETALHE DA TURMA — US-08, US-10, US-12
 * =============================================================================
 *
 * Três blocos, em ordem de uso:
 *
 *   1. **Listas por dia** — atalho para a chamada de cada dia da turma.
 *   2. **Tabela de preços** — quanto custa treinar 1, 2, 3… dias por semana.
 *   3. **Matriculados** — com o valor em vigor de cada um.
 *
 * ---------------------------------------------------------------------------
 * O VALOR EXIBIDO É DERIVADO, NUNCA LIDO DIRETO
 * ---------------------------------------------------------------------------
 * A coluna de valor chama `amountInForce`, que decide entre o valor corrente e
 * o agendado comparando com a data de hoje.
 *
 * Ler `monthlyAmount` direto mostraria o valor certo quase sempre — e o
 * errado exatamente na virada do mês, quando o dono confere a cobrança. Um
 * valor errado nessa hora é o tipo de erro que faz alguém voltar para a
 * planilha.
 * =============================================================================
 */

interface ClassDetailViewProps {
  readonly classDetail: ClassDetail
  readonly enrollments: readonly EnrollmentDetail[]
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'prices' }
  | { readonly kind: 'amount'; readonly enrollment: EnrollmentDetail }
  | { readonly kind: 'days'; readonly enrollment: EnrollmentDetail }
  | { readonly kind: 'end'; readonly enrollment: EnrollmentDetail }

export function ClassDetailView({ classDetail, enrollments }: ClassDetailViewProps) {
  const router = useRouter()
  const [dialog, setDialog] = useState<Dialog>({ kind: 'none' })
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const today = new Date()
  const days = sortWeekdays(classDetail.days)

  // Quantidades de dias ainda sem preço. Uma turma com tabela incompleta
  // aceita matrícula, mas sem sugestão de valor — o dono precisa saber disso
  // antes de matricular, não durante (RN-71).
  const missing = days
    .map((_, index) => index + 1)
    .filter((dayCount) => priceFor(classDetail.prices, dayCount) === null)

  function close() {
    setDialog({ kind: 'none' })
    setError(undefined)
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(undefined)
    startTransition(async () => {
      const result = await action()
      if (!result.ok) {
        setError(result.error ?? 'Não foi possível concluir a operação.')
        return
      }
      close()
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6" data-testid="class-detail">
      <header className="flex flex-col gap-1">
        <Link href="/classes" className="text-sm text-on-surface-muted underline">
          Voltar para turmas
        </Link>

        <h1 className="text-xl font-semibold text-on-surface">{classDetail.name}</h1>

        <p className="text-on-surface-muted">
          {formatWeekdayList(days)} · {classDetail.schedule}
        </p>

        <p className="text-sm text-on-surface-muted">
          {classDetail.teacherName ?? 'Sem professor'}
          {classDetail.level !== null && ` · ${classDetail.level}`}
        </p>
      </header>

      {/* ---- 1. Listas por dia ---- */}
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Lista de chamada</h2>

        <ul className="flex flex-wrap gap-2" data-testid="class-detail-day-links">
          {days.map((day) => (
            <li key={day}>
              <Link
                href={`/classes/${classDetail.id}/${weekdayToSlug(day)}`}
                className="inline-flex min-h-touch items-center rounded-lg border border-border-strong px-4 text-base text-on-surface hover:bg-brand-50"
                data-testid={`class-detail-day-link-${day}`}
              >
                {WEEKDAY_LABEL[day]}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- 2. Tabela de preços ---- */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-on-surface">Valores</h2>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDialog({ kind: 'prices' })}
            data-testid="class-detail-prices-button"
          >
            {classDetail.prices.length === 0 ? 'Definir' : 'Alterar'}
          </Button>
        </div>

        {classDetail.prices.length === 0 ? (
          <EmptyState
            title="Nenhum valor definido"
            description="Sem tabela, a matrícula não sugere valor e cada aluno precisa ser digitado à mão."
            data-testid="class-detail-prices-empty"
          />
        ) : (
          <ul className="flex flex-col gap-1" data-testid="class-detail-price-table">
            {classDetail.prices.map((tier) => (
              <li
                key={tier.dayCount}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                data-testid={`class-detail-price-${tier.dayCount}`}
              >
                <span className="text-on-surface">
                  {tier.dayCount} {tier.dayCount === 1 ? 'dia' : 'dias'} por semana
                </span>
                <span className="font-medium text-on-surface">{formatBRL(tier.amount)}</span>
              </li>
            ))}
          </ul>
        )}

        {missing.length > 0 && (
          <p
            className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-on-surface"
            data-testid="class-detail-missing-prices"
          >
            Falta o valor para {missing.join(' e ')}{' '}
            {missing.length === 1 && missing[0] === 1 ? 'dia' : 'dias'} por semana.
          </p>
        )}
      </section>

      {/* ---- 3. Matriculados ---- */}
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">
          Matriculados ({enrollments.length})
        </h2>

        {error !== undefined && dialog.kind === 'none' && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}

        {enrollments.length === 0 ? (
          <EmptyState
            title="Nenhum aluno matriculado nesta turma"
            description="A matrícula é feita a partir da tela de alunos."
            action={
              <Link href="/students" className="text-sm font-medium text-primary underline">
                Ir para alunos
              </Link>
            }
            data-testid="class-detail-enrollments-empty"
          />
        ) : (
          <ul className="flex flex-col gap-2" data-testid="class-detail-enrollment-list">
            {enrollments.map((enrollment) => {
              const inForce = amountInForce(enrollment, today)
              const pending = hasPendingAmount(enrollment, today)

              return (
                <li
                  key={enrollment.id}
                  className="flex flex-col gap-3 rounded-xl border border-border p-4"
                  data-testid={`class-detail-enrollment-${enrollment.id}`}
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="text-lg font-medium text-on-surface">{enrollment.studentName}</p>

                    <p className="text-sm text-on-surface-muted">
                      {formatWeekdayList(enrollment.days)}
                    </p>

                    <p className="text-sm text-on-surface">
                      {formatBRL(inForce)} · vence dia {enrollment.dueDay}
                    </p>

                    {/*
                      RN-86: o valor agendado não substitui o exibido. Ele
                      aparece como aviso, com a data em que passa a valer.
                    */}
                    {pending && enrollment.nextAmount !== null && (
                      <p
                        className="text-sm text-on-surface-muted"
                        data-testid={`class-detail-pending-amount-${enrollment.id}`}
                      >
                        A partir de {formatMonthDay(enrollment.nextAmountEffectiveFrom)}:{' '}
                        {formatBRL(enrollment.nextAmount)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setDialog({ kind: 'amount', enrollment })}
                      data-testid={`class-detail-amount-button-${enrollment.id}`}
                    >
                      Alterar valor
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setDialog({ kind: 'days', enrollment })}
                      data-testid={`class-detail-days-button-${enrollment.id}`}
                    >
                      Alterar dias
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setDialog({ kind: 'end', enrollment })}
                      data-testid={`class-detail-end-button-${enrollment.id}`}
                    >
                      Encerrar
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* ---- Tabela de preços ---- */}
      <Modal
        open={dialog.kind === 'prices'}
        title="Valores da turma"
        onClose={close}
        data-testid="class-detail-prices-modal"
      >
        <ActionForm
          action={(formData) => {
            formData.set('classId', classDetail.id)
            return run(() => setClassPricesAction(formData))
          }}
          className="flex flex-col gap-4"
          noValidate
        >
          <p className="text-sm text-on-surface-muted">
            Um valor para cada quantidade de dias por semana. Não precisam ser proporcionais — quem
            treina duas vezes pode pagar menos que o dobro.
          </p>

          {days.map((_, index) => {
            const dayCount = index + 1
            const current = priceFor(classDetail.prices, dayCount)

            return (
              <AmountField
                key={dayCount}
                name={`amount-${dayCount}`}
                label={`${dayCount} ${dayCount === 1 ? 'dia' : 'dias'} por semana`}
                defaultValue={current ?? undefined}
                required
                disabled={isPending}
                data-testid={`class-detail-prices-amount-${dayCount}`}
              />
            )
          })}

          {error !== undefined && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="accent"
            fullWidth
            disabled={isPending}
            data-testid="class-detail-prices-submit-button"
          >
            {isPending ? 'Salvando…' : 'Salvar valores'}
          </Button>
        </ActionForm>
      </Modal>

      {/* ---- Alteração de valor ---- */}
      <Modal
        open={dialog.kind === 'amount'}
        title="Alterar valor"
        onClose={close}
        data-testid="class-detail-amount-modal"
      >
        {dialog.kind === 'amount' && (
          <ActionForm
            action={(formData) => {
              formData.set('enrollmentId', dialog.enrollment.id)
              return run(() => changeEnrollmentAmountAction(formData))
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <p className="text-on-surface">
              Mensalidade de <strong>{dialog.enrollment.studentName}</strong>.
            </p>

            <AmountField
              name="amount"
              label="Novo valor"
              defaultValue={amountInForce(dialog.enrollment, today)}
              effectiveNoticeMonth={nextMonthName(today)}
              required
              disabled={isPending}
              data-testid="class-detail-amount-field"
            />

            {error !== undefined && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="accent"
              fullWidth
              disabled={isPending}
              data-testid="class-detail-amount-submit-button"
            >
              {isPending ? 'Salvando…' : 'Agendar novo valor'}
            </Button>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Alteração de dias ---- */}
      <Modal
        open={dialog.kind === 'days'}
        title="Alterar dias"
        onClose={close}
        data-testid="class-detail-days-modal"
      >
        {dialog.kind === 'days' && (
          <ActionForm
            action={(formData) => {
              formData.set('enrollmentId', dialog.enrollment.id)
              return run(() => changeEnrollmentDaysAction(formData))
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <p className="text-on-surface">
              Dias de <strong>{dialog.enrollment.studentName}</strong> nesta turma.
            </p>

            <WeekdayPicker
              name="days"
              legend="Dias de treino"
              available={classDetail.days}
              defaultValue={dialog.enrollment.days}
              disabled={isPending}
              data-testid="class-detail-days-picker"
            />

            {/*
              Mudar os dias **não** muda o valor: são decisões separadas. O
              dono pode ter combinado outra coisa com a família, e aplicar a
              tabela por conta própria alteraria uma cobrança sem que ninguém
              pedisse.
            */}
            <p className="text-sm text-on-surface-muted">
              O valor da mensalidade não muda sozinho. Se precisar ajustá-lo, use “Alterar valor”.
            </p>

            {error !== undefined && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="accent"
              fullWidth
              disabled={isPending}
              data-testid="class-detail-days-submit-button"
            >
              {isPending ? 'Salvando…' : 'Salvar dias'}
            </Button>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Encerramento ---- */}
      <Modal
        open={dialog.kind === 'end'}
        title="Encerrar matrícula"
        onClose={close}
        data-testid="class-detail-end-modal"
      >
        {dialog.kind === 'end' && (
          <ActionForm
            action={(formData) => {
              formData.set('enrollmentId', dialog.enrollment.id)
              return run(() => endEnrollmentAction(formData))
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <p className="text-on-surface">
              <strong>{dialog.enrollment.studentName}</strong> sai das listas de chamada desta turma
              a partir da data informada.
            </p>

            <p className="text-sm text-on-surface-muted">
              Os pagamentos já registrados permanecem nos relatórios.
            </p>

            <Field
              label="Data de encerramento"
              name="endedAt"
              type="date"
              defaultValue={toDateInput(today)}
              required
              disabled={isPending}
              data-testid="class-detail-end-date-input"
            />

            {error !== undefined && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={close}
                data-testid="class-detail-end-cancel-button"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="danger"
                fullWidth
                disabled={isPending}
                data-testid="class-detail-end-confirm-button"
              >
                {isPending ? 'Salvando…' : 'Encerrar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  )
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', { month: 'long' })
const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })

/** Nome do mês seguinte, para o aviso de vigência (RN-91). */
function nextMonthName(reference: Date): string {
  const next = new Date(reference.getFullYear(), reference.getMonth() + 1, 1)
  return MONTH_FORMATTER.format(next)
}

function formatMonthDay(value: Date | null): string {
  return value === null ? '' : DATE_FORMATTER.format(value)
}

function toDateInput(value: Date): string {
  const year = String(value.getFullYear()).padStart(4, '0')
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

