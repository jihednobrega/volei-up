'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { formatCpf } from '@/lib/domain/cpf'
import { ageOn, requiresGuardian } from '@/lib/domain/student'
import type { StudentDetail } from '@/lib/db/students'

/**
 * =============================================================================
 * FORMULÁRIO DE ALUNO — US-04, RN-56, RN-57, RN-60
 * =============================================================================
 *
 * O bloco do responsável **aparece** quando a data de nascimento indica menor
 * de 18 anos, e só então.
 *
 * A alternativa seria manter os campos sempre visíveis e reclamar no envio.
 * Isso deixaria o dono digitando dados de responsável para um aluno adulto —
 * ou, pior, deixando em branco e descobrindo o erro depois de preencher o
 * resto do cadastro, em pé, na quadra.
 *
 * ⚠️ Isto é conveniência de digitação, **não** a regra. A regra vive no
 * `studentSchema`, que reavalia a menoridade no servidor. A interface pode
 * mudar; a exigência não.
 *
 * ⚠️ A idade é avaliada **na data do cadastro** e não recalculada depois
 * (RN-60). Quem completa 18 anos não perde o responsável já registrado — a
 * relação de quem paga costuma continuar.
 * =============================================================================
 */

interface StudentFormProps {
  readonly student?: StudentDetail | undefined
  readonly error?: string | undefined
  readonly isPending: boolean
  readonly submitLabel: string
  readonly 'data-testid': string
}

export function StudentForm({
  student,
  error,
  isPending,
  submitLabel,
  'data-testid': testId,
}: StudentFormProps) {
  const [birthDate, setBirthDate] = useState(
    student === undefined ? '' : toDateInput(student.birthDate),
  )

  const parsed = parseDateInput(birthDate)
  const today = new Date()

  const showGuardian = parsed !== null && requiresGuardian(parsed, today)
  const age = parsed === null ? null : ageOn(parsed, today)

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Nome do aluno"
        name="name"
        defaultValue={student?.name ?? ''}
        required
        disabled={isPending}
        autoComplete="off"
        data-testid={`${testId}-name-input`}
      />

      <Field
        label="Data de nascimento"
        name="birthDate"
        type="date"
        value={birthDate}
        onChange={(event) => setBirthDate(event.target.value)}
        required
        disabled={isPending}
        hint={age === null ? undefined : `${age} anos`}
        data-testid={`${testId}-birthdate-input`}
      />

      <Field
        label="Telefone do aluno"
        name="phone"
        type="tel"
        inputMode="tel"
        defaultValue={student?.phone ?? ''}
        disabled={isPending}
        hint="Opcional. Com DDD."
        data-testid={`${testId}-phone-input`}
      />

      {showGuardian && (
        <fieldset
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted p-4"
          data-testid={`${testId}-guardian-fieldset`}
        >
          <legend className="px-1 text-sm font-medium text-on-surface">Responsável</legend>

          <p className="text-sm text-on-surface-muted">
            Aluno menor de 18 anos. Estes dados são obrigatórios.
          </p>

          <Field
            label="Nome do responsável"
            name="guardianName"
            defaultValue={student?.guardianName ?? ''}
            required
            disabled={isPending}
            autoComplete="off"
            data-testid={`${testId}-guardian-name-input`}
          />

          <Field
            label="Contato do responsável"
            name="guardianPhone"
            type="tel"
            inputMode="tel"
            defaultValue={student?.guardianPhone ?? ''}
            required
            disabled={isPending}
            data-testid={`${testId}-guardian-phone-input`}
          />

          <Field
            label="CPF do responsável"
            name="guardianCpf"
            inputMode="numeric"
            defaultValue={
              student?.guardianCpf === null || student?.guardianCpf === undefined
                ? ''
                : formatCpf(student.guardianCpf)
            }
            required
            disabled={isPending}
            hint="Pode digitar com ou sem pontos."
            data-testid={`${testId}-guardian-cpf-input`}
          />
        </fieldset>
      )}

      {error !== undefined && (
        <p role="alert" className="text-sm font-medium text-danger" data-testid={`${testId}-error`}>
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="accent"
        fullWidth
        disabled={isPending}
        data-testid={`${testId}-submit-button`}
      >
        {isPending ? 'Salvando…' : submitLabel}
      </Button>
    </div>
  )
}

/** `Date` → `"2010-04-15"`, o formato que o campo de data exige. */
function toDateInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  const day = String(value.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * `"2010-04-15"` → `Date`, ou `null` enquanto a digitação estiver incompleta.
 *
 * Interpretado ao meio-dia UTC: uma data de nascimento à meia-noite pode
 * recuar um dia ao ser exibida em fuso negativo, e o aluno "nasceria" no dia
 * anterior. O meio-dia mantém a data estável em qualquer fuso do país.
 */
function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const parsed = new Date(`${value}T12:00:00.000Z`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}
