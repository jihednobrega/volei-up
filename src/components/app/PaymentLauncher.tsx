'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { SearchField } from '@/components/ui/SearchField'
import { Alert } from '@/components/ui/Alert'
import { SelectField } from '@/components/ui/SelectField'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { AmountField } from '@/components/ui/AmountField'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  firstOpenMonthAction,
  recordPaymentAction,
  type PaymentOutcome,
} from '@/lib/actions/payments'
import { formatBRL } from '@/lib/domain/money'
import { writeFlash } from '@/lib/flash'

/**
 * =============================================================================
 * LANÇAMENTO DE PAGAMENTO — US-14
 * =============================================================================
 *
 * A tela mais crítica do dono, como a lista da aula é a do professor.
 *
 * O cenário: ele está **em pé, na quadra, com o pai do aluno esperando**. O
 * pai diz "paguei o do Joãozinho". Três toques a partir da tela inicial.
 *
 *   toque 1  "Lançar pagamento", na tela inicial
 *   toque 2  toca no aluno, depois de digitar parte do nome
 *   toque 3  "Confirmar"
 *
 * Tudo entre o toque 2 e o 3 já vem preenchido:
 *
 *   matrícula ...  única, então não há seletor na tela
 *   mês .........  primeiro em aberto (Q2=B)
 *   valor .......  valor em vigor NAQUELE mês
 *   data ........  hoje
 *   forma .......  a última usada
 *
 * ---------------------------------------------------------------------------
 * ⚠️ O SELETOR DE MATRÍCULA NÃO EXISTE QUANDO HÁ UMA SÓ
 * ---------------------------------------------------------------------------
 * Não aparece desabilitado nem pré-selecionado: não está no DOM.
 *
 * Mesmo princípio do `WeekdayPicker` (D-16). Um controle com uma única opção é
 * uma decisão que o dono precisa processar sem ter decisão nenhuma a tomar — e
 * é um toque a mais no caminho de três.
 * =============================================================================
 */

export interface PayableStudent {
  readonly id: string
  readonly name: string
  readonly enrollments: readonly {
    readonly id: string
    readonly className: string
    readonly schedule: string
  }[]
}

interface PaymentLauncherProps {
  readonly students: readonly PayableStudent[]
  readonly lastMethod: string | null
}

interface Warning {
  readonly kind: 'ALREADY_SETTLED' | 'BEFORE_CUTOFF'
  readonly message: string
  readonly detail: string
}

const METHOD_LABEL: Readonly<Record<string, string>> = {
  PIX: 'PIX',
  CASH: 'Dinheiro',
  CARD: 'Cartão',
  TRANSFER: 'Transferência',
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function PaymentLauncher({ students, lastMethod }: PaymentLauncherProps) {
  const router = useRouter()

  const [term, setTerm] = useState('')
  const [student, setStudent] = useState<PayableStudent | null>(null)
  const [enrollmentId, setEnrollmentId] = useState('')
  const [referenceMonth, setReferenceMonth] = useState('')
  const [warning, setWarning] = useState<Warning | null>(null)
  const [pendingForm, setPendingForm] = useState<FormData | null>(null)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const matches = useMemo(() => {
    const normalized = normalize(term)
    if (normalized === '') return students.slice(0, 12)
    return students.filter((item) => normalize(item.name).includes(normalized)).slice(0, 12)
  }, [students, term])

  /** Escolhe o aluno e adianta tudo o que der para adiantar. */
  function choose(chosen: PayableStudent) {
    setStudent(chosen)
    setError(undefined)

    const only = chosen.enrollments.length === 1 ? chosen.enrollments[0] : undefined
    const id = only?.id ?? ''
    setEnrollmentId(id)

    if (id !== '') void suggestMonth(id)
  }

  /** Q2=B — sugere o primeiro mês em aberto, não o mês corrente. */
  function suggestMonth(id: string) {
    startTransition(async () => {
      const result = await firstOpenMonthAction(id, new Date())

      if (!result.ok) {
        setError(result.error)
        return
      }

      // Sem mês em aberto, o mês corrente é o padrão — pagamento adiantado é
      // prática comum e não deve exigir digitação.
      setReferenceMonth(toMonthInput(result.data ?? new Date()))
    })
  }

  function submit(formData: FormData) {
    setError(undefined)

    startTransition(async () => {
      const result = await recordPaymentAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      const outcome: PaymentOutcome = result.data

      if ('kind' in outcome) {
        setWarning(describe(outcome))
        setPendingForm(formData)
        return
      }

      /*
        ⚠️ A confirmação nomeia o aluno e o valor, e não é enfeite.

        Este é o único fluxo do sistema que **troca de rota** ao concluir: o
        dono é levado para a tela inicial. Sem isto, a operação gravava e nada
        na tela dizia — ele ficava sem saber se precisava lançar de novo, que é
        exatamente a insegurança da planilha que o sistema veio substituir.

        O valor vem do formulário, não do estado local, porque é o que foi
        efetivamente enviado — se a ação normalizou algo, é isso que o dono
        precisa ver confirmado.
      */
      const amountRaw = formData.get('amount')
      const amountLabel = typeof amountRaw === 'string' ? amountRaw.trim() : ''

      /* `student` é sempre não-nulo aqui — o formulário só existe no passo 2 —
         mas o tipo não sabe disso, e o fallback é preferível a uma asserção. */
      const who = student?.name ?? 'O aluno'

      writeFlash({
        tone: 'success',
        text:
          amountLabel === ''
            ? `Pagamento de ${who} registrado.`
            : `Pagamento de ${who} registrado — R$ ${amountLabel}.`,
      })

      router.push('/')
      router.refresh()
    })
  }

  function confirmDespiteWarning() {
    if (pendingForm === null || warning === null) return

    pendingForm.set(
      warning.kind === 'ALREADY_SETTLED' ? 'confirmSettled' : 'confirmBeforeCutoff',
      'true',
    )

    setWarning(null)
    submit(pendingForm)
  }

  // ---- Passo 1: escolha do aluno ----
  if (student === null) {
    return (
      <div
        className="mx-auto flex w-full max-w-[40rem] flex-col gap-base"
        data-testid="payment-launcher"
      >
        <PageHeader title="Lançar pagamento" />

        <SearchField
          label="Aluno"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Comece a digitar o nome"
          autoFocus
          data-testid="payment-launcher-search"
        />

        {matches.length === 0 ? (
          <EmptyState
            title="Nenhum aluno encontrado"
            description="Confira a escrita do nome."
            data-testid="payment-launcher-empty"
          />
        ) : (
          <ul className="flex flex-col gap-tight" data-testid="payment-launcher-results">
            {matches.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => choose(item)}
                  className="flex min-h-touch w-full items-center justify-between rounded-card border border-border bg-surface px-4 py-3 shadow-raised text-left hover:bg-surface-muted"
                  data-testid={`payment-launcher-student-${item.id}`}
                >
                  <span className="text-body font-medium text-on-surface">{item.name}</span>
                  <span className="text-sm text-on-surface-muted">
                    {item.enrollments.length === 1
                      ? item.enrollments[0]?.className
                      : `${item.enrollments.length} turmas`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const chosen = student.enrollments.find((item) => item.id === enrollmentId)

  // ---- Passo 2: dados do pagamento ----
  return (
    <div
      className="mx-auto flex w-full max-w-[40rem] flex-col gap-base"
      data-testid="payment-launcher-form"
    >
      {/*
        ⚠️ Controle de verdade, não link disfarçado.

        Este é o **único** caminho de volta do passo 2 para o passo 1, no fluxo
        mais crítico do sistema. Era um `<button>` de 14px com sublinhado —
        parecia link, era botão, e tinha alvo bem abaixo dos 44px do NFR-47.

        O cenário torna isso pior do que parece: o dono está em pé, na quadra,
        com o pai do aluno esperando. Se escolheu o aluno errado, precisa
        acertar de primeira; errar o alvo aqui significa tocar de novo com o
        pai olhando.

        `ghost` e não `accent`: corrigir a escolha não é a ação principal da
        tela — a ação principal é confirmar o pagamento.
      */}
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          setStudent(null)
          setEnrollmentId('')
          setReferenceMonth('')
        }}
        className="self-start"
        data-testid="payment-launcher-back"
      >
        ← Trocar aluno
      </Button>

      <PageHeader title={student.name} />

      <ActionForm action={submit} className="flex flex-col gap-base" noValidate>
        <input type="hidden" name="type" value="MONTHLY_FEE" />
        {/* Falsas por padrão: um formulário nunca pula os avisos. */}
        <input type="hidden" name="confirmSettled" value="false" />
        <input type="hidden" name="confirmBeforeCutoff" value="false" />

        {student.enrollments.length === 1 ? (
          // Uma matrícula: nenhum seletor. Ver o cabeçalho do arquivo.
          <input type="hidden" name="enrollmentId" value={enrollmentId} />
        ) : (
          <SelectField
            label="Turma"
            name="enrollmentId"
            value={enrollmentId}
            onChange={(event) => {
              setEnrollmentId(event.target.value)
              if (event.target.value !== '') suggestMonth(event.target.value)
            }}
            required
            disabled={isPending}
            data-testid="payment-launcher-enrollment-select"
          >
            <option value="">Escolha a turma</option>
            {student.enrollments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.className} · {item.schedule}
              </option>
            ))}
          </SelectField>
        )}

        {chosen !== undefined && (
          <p className="text-sm text-on-surface-muted" data-testid="payment-launcher-class">
            {chosen.className} · {chosen.schedule}
          </p>
        )}

        <Field
          label="Mês de referência"
          name="referenceMonth"
          /* Seletor de mês, não de data: o dia não significa nada aqui, e
             um seletor de dia obrigaria a escolher um irrelevante. */
          type="month"
          value={referenceMonth}
          onChange={(event) => setReferenceMonth(event.target.value)}
          required
          disabled={isPending}
          hint="Sugerido: o mês mais antigo ainda em aberto."
          data-testid="payment-launcher-month"
        />

        <AmountField
          name="amount"
          label="Valor recebido"
          required
          disabled={isPending}
          data-testid="payment-launcher-amount"
        />

        <Field
          label="Data do pagamento"
          name="paidAt"
          type="date"
          defaultValue={todayInput()}
          required
          disabled={isPending}
          hint="Quando o dinheiro entrou, não quando você está lançando."
          data-testid="payment-launcher-paidat"
        />

        <SelectField
          label="Forma de pagamento"
          name="method"
          defaultValue={lastMethod ?? 'PIX'}
          required
          disabled={isPending}
          data-testid="payment-launcher-method"
        >
          {Object.entries(METHOD_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>

        {error !== undefined && <Alert data-testid="payment-launcher-error">{error}</Alert>}

        <Button
          type="submit"
          variant="accent"
          fullWidth
          disabled={isPending || enrollmentId === ''}
          data-testid="payment-launcher-submit"
        >
          {isPending ? 'Salvando…' : 'Confirmar'}
        </Button>
      </ActionForm>

      {/*
        Os dois avisos usam o mesmo diálogo: ambos chegam como sucesso com
        carga informativa, ambos oferecem caminho para seguir (RN-118, RN-135).
      */}
      <Modal
        open={warning !== null}
        title={warning?.kind === 'BEFORE_CUTOFF' ? 'Período anterior ao sistema' : 'Mês já quitado'}
        onClose={() => setWarning(null)}
        data-testid="payment-launcher-warning-modal"
      >
        {warning !== null && (
          <div className="flex flex-col gap-base">
            <p className="text-on-surface">{warning.message}</p>
            <p className="text-sm text-on-surface-muted">{warning.detail}</p>

            <div className="flex gap-tight">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => setWarning(null)}
                data-testid="payment-launcher-warning-cancel"
              >
                Revisar
              </Button>
              <Button
                type="button"
                variant="accent"
                fullWidth
                disabled={isPending}
                onClick={confirmDespiteWarning}
                data-testid="payment-launcher-warning-confirm"
              >
                {isPending ? 'Salvando…' : 'Lançar assim mesmo'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function describe(outcome: Extract<PaymentOutcome, { kind: string }>): Warning {
  if (outcome.kind === 'BEFORE_CUTOFF') {
    return {
      kind: 'BEFORE_CUTOFF',
      message: `${formatMonth(outcome.referenceMonth)} é anterior ao início do sistema (${formatDate(outcome.cutoffDate)}).`,
      detail:
        'Esse período ficou nas planilhas. O lançamento será registrado e marcado como anterior ao início.',
    }
  }

  return {
    kind: 'ALREADY_SETTLED',
    message: `${formatMonth(outcome.referenceMonth)} já está quitado — ${formatBRL(outcome.alreadyReceived)} recebidos de ${formatBRL(outcome.amountInForce)}.`,
    detail: 'Pode ser correção ou pagamento adiantado. Se estiver certo, confirme.',
  }
}

function formatMonth(value: Date): string {
  const text = MONTH_FORMATTER.format(value)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(value)
}

/** `Date` → `"2026-03"`, formato do campo de mês. */
function toMonthInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function todayInput(): string {
  const now = new Date()
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Ignora acento e caixa, como na busca de alunos. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

