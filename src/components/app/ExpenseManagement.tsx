'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { AmountField } from '@/components/ui/AmountField'
import {
  createCategoryAction,
  createExpenseAction,
  deleteExpenseAction,
  updateExpenseAction,
} from '@/lib/actions/expenses'
import { formatBRL } from '@/lib/domain/money'
import type { CategoryDetail } from '@/lib/db/expense-categories'
import type { ExpenseDetail } from '@/lib/db/expenses'
import type { PeriodSummary } from '@/lib/actions/expenses'

/**
 * =============================================================================
 * DESPESAS — US-15
 * =============================================================================
 *
 * ⚠️ Aqui existem editar e excluir, e em pagamento não existem.
 *
 * O critério é quem é afetado: a família pode questionar uma cobrança, e por
 * isso o histórico de pagamento é imutável. A despesa é a contabilidade do
 * dono consigo mesmo (RN-125, RN-126).
 *
 * O resultado do período aparece no topo, antes da lista. É a pergunta da
 * história — "saber se o mês fechou positivo" — e ela se responde antes de
 * qualquer detalhe.
 * =============================================================================
 */

interface ExpenseManagementProps {
  readonly expenses: readonly ExpenseDetail[]
  readonly categories: readonly CategoryDetail[]
  readonly summary: PeriodSummary
  readonly monthLabel: string
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'create' }
  | { readonly kind: 'edit'; readonly expense: ExpenseDetail }
  | { readonly kind: 'delete'; readonly expense: ExpenseDetail }
  | { readonly kind: 'category' }

const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })

export function ExpenseManagement({
  expenses,
  categories,
  summary,
  monthLabel,
}: ExpenseManagementProps) {
  const router = useRouter()
  const [dialog, setDialog] = useState<Dialog>({ kind: 'none' })
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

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

  const isNegative = summary.result < 0

  return (
    <div className="flex flex-col gap-5" data-testid="expense-management">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-on-surface">Despesas</h1>
        <Button
          type="button"
          variant="accent"
          onClick={() => setDialog({ kind: 'create' })}
          data-testid="expense-management-new-button"
        >
          Nova despesa
        </Button>
      </div>

      {/* ---- Resultado do período ---- */}
      <section
        className="flex flex-col gap-2 rounded-xl border border-border p-4"
        data-testid="expense-management-summary"
      >
        <h2 className="text-sm font-medium text-on-surface-muted">{monthLabel}</h2>

        {/*
          U4 — a receita passou de caixa para competência (C2=A): ela soma o
          que o mês **cobre**, não o que entrou nele.

          O rótulo mudou junto. "Recebido" descrevia a visão de caixa e
          passaria a mentir; "Receita do mês" é o que o número virou.
        */}
        <dl className="flex flex-col gap-1">
          <div className="flex justify-between">
            <dt className="text-on-surface">Receita do mês</dt>
            <dd className="font-medium text-on-surface" data-testid="expense-summary-income">
              {formatBRL(summary.income)}
            </dd>
          </div>

          <div className="flex justify-between">
            <dt className="text-on-surface">Gasto</dt>
            <dd className="font-medium text-on-surface" data-testid="expense-summary-spent">
              {formatBRL(summary.spent)}
            </dd>
          </div>

          <div className="flex justify-between border-t border-border pt-1">
            <dt className="font-medium text-on-surface">Resultado</dt>
            {/*
              ⚠️ Resultado negativo é exibido como negativo, em cor de alerta.
              Truncar em zero ou mostrar o módulo esconderia o prejuízo de quem
              precisa reagir a ele — que é a pergunta da própria história.
            */}
            <dd
              className={[
                'font-semibold',
                isNegative ? 'text-danger' : 'text-success',
              ].join(' ')}
              data-testid="expense-summary-result"
            >
              {formatBRL(summary.result)}
            </dd>
          </div>
        </dl>
      </section>

      {error !== undefined && dialog.kind === 'none' && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {expenses.length === 0 ? (
        <EmptyState
          title="Nenhuma despesa neste período"
          description="Lance as despesas da escola para acompanhar o resultado do mês."
          data-testid="expense-management-empty"
        />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="expense-management-list">
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4"
              data-testid={`expense-management-row-${expense.id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-on-surface">{expense.description}</span>
                  <span className="text-sm text-on-surface-muted">
                    {expense.categoryName} · {DATE_FORMATTER.format(expense.spentAt)}
                  </span>
                </div>
                <span className="font-medium text-on-surface">{formatBRL(expense.amount)}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialog({ kind: 'edit', expense })}
                  data-testid={`expense-management-edit-${expense.id}`}
                >
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialog({ kind: 'delete', expense })}
                  data-testid={`expense-management-delete-${expense.id}`}
                >
                  Excluir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Button
        type="button"
        variant="ghost"
        onClick={() => setDialog({ kind: 'category' })}
        data-testid="expense-management-new-category-button"
      >
        Nova categoria
      </Button>

      {/* ---- Lançamento ---- */}
      <Modal
        open={dialog.kind === 'create'}
        title="Nova despesa"
        onClose={close}
        data-testid="expense-management-create-modal"
      >
        <ActionForm
          action={(formData) => run(() => createExpenseAction(formData))}
          className="flex flex-col gap-4"
          noValidate
        >
          <ExpenseFields categories={categories} isPending={isPending} testId="expense-create" />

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
            data-testid="expense-management-create-submit"
          >
            {isPending ? 'Salvando…' : 'Lançar'}
          </Button>
        </ActionForm>
      </Modal>

      {/* ---- Edição ---- */}
      <Modal
        open={dialog.kind === 'edit'}
        title="Editar despesa"
        onClose={close}
        data-testid="expense-management-edit-modal"
      >
        {dialog.kind === 'edit' && (
          <ActionForm
            action={(formData) => run(() => updateExpenseAction(dialog.expense.id, formData))}
            className="flex flex-col gap-4"
            noValidate
          >
            <ExpenseFields
              categories={categories}
              isPending={isPending}
              expense={dialog.expense}
              testId="expense-edit"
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
              data-testid="expense-management-edit-submit"
            >
              {isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Exclusão ---- */}
      <Modal
        open={dialog.kind === 'delete'}
        title="Excluir despesa"
        onClose={close}
        data-testid="expense-management-delete-modal"
      >
        {dialog.kind === 'delete' && (
          <ActionForm
            action={(formData) => {
              formData.set('expenseId', dialog.expense.id)
              return run(() => deleteExpenseAction(formData))
            }}
            className="flex flex-col gap-4"
          >
            <p className="text-on-surface">
              <strong>{dialog.expense.description}</strong> — {formatBRL(dialog.expense.amount)}
            </p>
            <p className="text-sm text-on-surface-muted">
              A despesa sai do resultado do período. O registro de quem excluiu fica na auditoria.
            </p>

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
                data-testid="expense-management-delete-cancel"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="danger"
                fullWidth
                disabled={isPending}
                data-testid="expense-management-delete-confirm"
              >
                {isPending ? 'Salvando…' : 'Excluir'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Nova categoria ---- */}
      <Modal
        open={dialog.kind === 'category'}
        title="Nova categoria"
        onClose={close}
        data-testid="expense-management-category-modal"
      >
        <ActionForm
          action={(formData) => run(() => createCategoryAction(formData))}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field
            label="Nome da categoria"
            name="name"
            required
            disabled={isPending}
            autoComplete="off"
            data-testid="expense-management-category-name"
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
            data-testid="expense-management-category-submit"
          >
            {isPending ? 'Salvando…' : 'Criar'}
          </Button>
        </ActionForm>
      </Modal>
    </div>
  )
}

function ExpenseFields({
  categories,
  isPending,
  expense,
  testId,
}: {
  readonly categories: readonly CategoryDetail[]
  readonly isPending: boolean
  readonly expense?: ExpenseDetail | undefined
  readonly testId: string
}) {
  return (
    <>
      <Field
        label="Descrição"
        name="description"
        defaultValue={expense?.description ?? ''}
        required
        disabled={isPending}
        autoComplete="off"
        data-testid={`${testId}-description`}
      />

      <AmountField
        name="amount"
        label="Valor"
        defaultValue={expense?.amount}
        required
        disabled={isPending}
        data-testid={`${testId}-amount`}
      />

      <Field
        label="Data"
        name="spentAt"
        type="date"
        defaultValue={toDateInput(expense?.spentAt ?? new Date())}
        required
        disabled={isPending}
        data-testid={`${testId}-date`}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${testId}-category`} className="text-sm font-medium text-on-surface">
          Categoria
        </label>
        <select
          id={`${testId}-category`}
          name="categoryId"
          defaultValue={expense?.categoryId ?? ''}
          required
          disabled={isPending}
          className="min-h-touch w-full rounded-lg border border-border-strong bg-surface px-3 text-base text-on-surface"
          data-testid={`${testId}-category-select`}
        >
          <option value="">Escolha a categoria</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
    </>
  )
}

function toDateInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  const day = String(value.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

