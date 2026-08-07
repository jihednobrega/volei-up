'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { useConfirmation } from '@/lib/use-confirmation'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { AmountField } from '@/components/ui/AmountField'
import { Money } from '@/components/ui/Money'
import {
  createCategoryAction,
  createExpenseAction,
  deleteExpenseAction,
  updateExpenseAction,
} from '@/lib/actions/expenses'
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
  const [confirmation, notify] = useConfirmation()

  function close() {
    setDialog({ kind: 'none' })
    setError(undefined)
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>, done?: string) {
    setError(undefined)
    startTransition(async () => {
      const result = await action()
      if (!result.ok) {
        setError(result.error ?? 'Não foi possível concluir a operação.')
        return
      }
      close()
      if (done !== undefined) notify(done)
      router.refresh()
    })
  }

  const isNegative = summary.result < 0

  return (
    <div className="flex flex-col gap-loose" data-testid="expense-management">
      <PageHeader
        title="Despesas"
        action={
          <Button
            type="button"
            variant="accent"
            onClick={() => setDialog({ kind: 'create' })}
            data-testid="expense-management-new-button"
          >
            Nova despesa
          </Button>
        }
      />

      {/* ---- Resultado do período ---- */}
      <section
        className="flex flex-col gap-tight rounded-card border border-border bg-surface p-4 shadow-raised"
        data-testid="expense-management-summary"
      >
        <h2 className="text-sm font-medium text-on-surface-muted">{monthLabel}</h2>

        {/*
          U4 — a receita passou de caixa para competência (C2=A): ela soma o
          que o mês **cobre**, não o que entrou nele.

          O rótulo mudou junto. "Recebido" descrevia a visão de caixa e
          passaria a mentir; "Receita do mês" é o que o número virou.
        */}
        {/*
          `tabular-nums` em toda a coluna não é preferência tipográfica: são
          três valores empilhados verticalmente para serem comparados, e sem
          dígitos de largura fixa eles não alinham — a vírgula de um cai sob
          o algarismo do outro.
        */}
        <dl className="flex flex-col gap-hair">
          <div className="flex justify-between">
            <dt className="text-on-surface">Receita do mês</dt>
            <dd className="font-medium">
              <Money cents={summary.income} data-testid="expense-summary-income" />
            </dd>
          </div>

          <div className="flex justify-between">
            <dt className="text-on-surface">Gasto</dt>
            <dd className="font-medium">
              <Money cents={summary.spent} data-testid="expense-summary-spent" />
            </dd>
          </div>

          <div className="mt-base flex items-end justify-between border-t border-border-strong pt-base">
            <dt className="font-medium text-on-surface">Resultado</dt>
            {/*
              ⚠️ Resultado negativo é exibido como negativo, em cor de alerta.
              Truncar em zero ou mostrar o módulo esconderia o prejuízo de quem
              precisa reagir a ele — que é a pergunta da própria história.
            */}
            <dd className="font-bold">
              <Money
                cents={summary.result}
                size="figure-xl"
                tone={isNegative ? 'negative' : 'positive'}
                data-testid="expense-summary-result"
              />
            </dd>
          </div>
        </dl>
      </section>

      {confirmation !== null && (
        <Alert tone="success" data-testid="expense-management-confirmation">{confirmation}</Alert>
      )}

      {error !== undefined && dialog.kind === 'none' && (
        <Alert data-testid="expense-management-error">{error}</Alert>
      )}

      {expenses.length === 0 ? (
        <EmptyState
          title="Nenhuma despesa neste período"
          description="Lance as despesas da escola para acompanhar o resultado do mês."
          data-testid="expense-management-empty"
        />
      ) : (
        <ul className="flex flex-col gap-tight" data-testid="expense-management-list">
          {expenses.map((expense) => (
            <Card
              as="li"
              row
              key={expense.id}
              data-testid={`expense-management-row-${expense.id}`}
            >
              <div className="flex items-start justify-between gap-snug md:min-w-0 md:flex-1 md:items-baseline">
                <div className="flex flex-col gap-0.5 md:min-w-0 md:flex-1 md:flex-row md:items-baseline md:gap-snug">
                  <span className="font-medium text-on-surface">{expense.description}</span>
                  <span className="text-sm text-on-surface-muted">
                    {expense.categoryName} · {DATE_FORMATTER.format(expense.spentAt)}
                  </span>
                </div>
                <Money cents={expense.amount} size="figure" data-testid={`expense-management-amount-${expense.id}`} />
              </div>

              <div className="flex flex-wrap gap-tight md:shrink-0 md:flex-nowrap">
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
            </Card>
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
          action={(formData) => run(() => createExpenseAction(formData), 'Despesa lançada.')}
          className="flex flex-col gap-base"
          noValidate
        >
          <ExpenseFields categories={categories} isPending={isPending} testId="expense-create" />

          {error !== undefined && (
            <Alert data-testid="expense-management-error-2">{error}</Alert>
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
            action={(formData) => run(() => updateExpenseAction(dialog.expense.id, formData), 'Despesa atualizada.')}
            className="flex flex-col gap-base"
            noValidate
          >
            <ExpenseFields
              categories={categories}
              isPending={isPending}
              expense={dialog.expense}
              testId="expense-edit"
            />

            {error !== undefined && (
              <Alert data-testid="expense-management-error-3">{error}</Alert>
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
              return run(() => deleteExpenseAction(formData), 'Despesa excluída.')
            }}
            className="flex flex-col gap-base"
          >
            <p className="text-on-surface">
              <strong>{dialog.expense.description}</strong> —{' '}
              <Money cents={dialog.expense.amount} data-testid="expense-management-delete-amount" />
            </p>
            <p className="text-sm text-on-surface-muted">
              A despesa sai do resultado do período. O registro de quem excluiu fica na auditoria.
            </p>

            {error !== undefined && (
              <Alert data-testid="expense-management-error-4">{error}</Alert>
            )}

            <div className="flex gap-tight">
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
          action={(formData) => run(() => createCategoryAction(formData), 'Categoria criada.')}
          className="flex flex-col gap-base"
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
            <Alert data-testid="expense-management-error-5">{error}</Alert>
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

      <SelectField
        label="Categoria"
        name="categoryId"
        defaultValue={expense?.categoryId ?? ''}
        required
        disabled={isPending}
        data-testid={`${testId}-category-select`}
      >
        <option value="">Escolha a categoria</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectField>
    </>
  )
}

function toDateInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  const day = String(value.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

