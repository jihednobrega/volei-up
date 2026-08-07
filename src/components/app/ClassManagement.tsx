'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Badge } from '@/components/ui/Badge'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { WeekdayPicker } from '@/components/ui/WeekdayPicker'
import { createClassAction, toggleClassActiveAction } from '@/lib/actions/classes'
import { formatWeekdayList } from '@/lib/weekday-labels'
import type { ClassListItem } from '@/lib/db/classes'

/**
 * =============================================================================
 * TURMAS — US-07
 * =============================================================================
 *
 * A lista mostra **os dias de cada turma**, não só o nome. É a informação que
 * o dono usa para decidir onde matricular: "o Joãozinho só pode terça e
 * quinta" resolve-se olhando a lista, sem abrir turma por turma.
 *
 * ⚠️ Turma **sem professor** é estado válido (Q8=A). A escola cadastra a turma
 * antes de definir quem dá a aula, e exigir o professor no cadastro faria o
 * dono inventar um — que depois ninguém corrigiria.
 * =============================================================================
 */

interface TeacherOption {
  readonly id: string
  readonly name: string
}

interface ClassManagementProps {
  readonly classes: readonly ClassListItem[]
  readonly teachers: readonly TeacherOption[]
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'create' }
  | { readonly kind: 'toggle'; readonly classItem: ClassListItem }

export function ClassManagement({ classes, teachers }: ClassManagementProps) {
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

  return (
    <div className="flex flex-col gap-loose" data-testid="class-management">
      <PageHeader
        title="Turmas"
        action={
          <Button
            type="button"
            variant="accent"
            onClick={() => setDialog({ kind: 'create' })}
            data-testid="class-management-new-button"
          >
            Nova turma
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          title="Nenhuma turma cadastrada ainda"
          description="Cadastre uma turma com seus dias de treino para poder matricular alunos."
          data-testid="class-management-empty"
        />
      ) : (
        <ul className="flex flex-col gap-tight" data-testid="class-management-list">
          {classes.map((classItem) => (
            <Card
              as="li"
              row
              key={classItem.id}
              data-testid={`class-management-row-${classItem.id}`}
            >
              <Link
                href={`/classes/${classItem.id}`}
                className="flex flex-col gap-0.5 md:min-w-0 md:flex-1 md:flex-row md:items-baseline md:gap-snug"
                data-testid={`class-management-link-${classItem.id}`}
              >
                <span className="text-body font-medium text-on-surface">
                  {classItem.name}
                  {!classItem.active && (
                    <Badge className="ml-2" data-testid="class-management-badge">inativa</Badge>
                  )}
                </span>

                <span className="text-sm text-on-surface-muted">
                  {formatWeekdayList(classItem.days)} · {classItem.schedule}
                </span>

                <span className="text-sm text-on-surface-muted">
                  {classItem.teacherName ?? 'Sem professor'} ·{' '}
                  {classItem.enrollmentCount}{' '}
                  {classItem.enrollmentCount === 1 ? 'aluno' : 'alunos'}
                </span>
              </Link>

              <div className="flex flex-wrap gap-tight md:shrink-0 md:flex-nowrap">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialog({ kind: 'toggle', classItem })}
                  data-testid={`class-management-toggle-button-${classItem.id}`}
                >
                  {classItem.active ? 'Desativar' : 'Reativar'}
                </Button>
              </div>
            </Card>
          ))}
        </ul>
      )}

      {/* ---- Cadastro ---- */}
      <Modal
        open={dialog.kind === 'create'}
        title="Nova turma"
        onClose={close}
        data-testid="class-management-create-modal"
      >
        <ActionForm
          action={(formData) => run(() => createClassAction(formData))}
          className="flex flex-col gap-base"
          noValidate
        >
          <Field
            label="Nome da turma"
            name="name"
            required
            disabled={isPending}
            autoComplete="off"
            data-testid="class-management-create-name-input"
          />

          <Field
            label="Nível"
            name="level"
            disabled={isPending}
            autoComplete="off"
            hint="Opcional. Iniciante, intermediário, avançado."
            data-testid="class-management-create-level-input"
          />

          <Field
            label="Horário"
            name="schedule"
            required
            disabled={isPending}
            autoComplete="off"
            hint="Como você fala com os alunos: 19h às 20h30."
            data-testid="class-management-create-schedule-input"
          />

          {/*
            Aqui o seletor mostra a semana inteira: é este cadastro que define
            quais dias a turma passa a oferecer. Na matrícula, o mesmo
            componente mostra apenas os dias escolhidos aqui.
          */}
          <WeekdayPicker
            name="days"
            legend="Dias de treino"
            disabled={isPending}
            hint="Estes serão os únicos dias oferecidos nas matrículas desta turma."
            data-testid="class-management-create-days"
          />

          <SelectField
            label="Professor"
            name="teacherId"
            defaultValue=""
            disabled={isPending}
            hint="Só o professor definido aqui vê a lista de chamada desta turma."
            data-testid="class-management-create-teacher-select"
          >
            <option value="">Sem professor por enquanto</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </SelectField>

          {error !== undefined && (
            <Alert data-testid="class-management-error">{error}</Alert>
          )}

          <Button
            type="submit"
            variant="accent"
            fullWidth
            disabled={isPending}
            data-testid="class-management-create-submit-button"
          >
            {isPending ? 'Salvando…' : 'Cadastrar'}
          </Button>
        </ActionForm>
      </Modal>

      {/* ---- Ativação e desativação ---- */}
      <Modal
        open={dialog.kind === 'toggle'}
        title={
          dialog.kind === 'toggle' && dialog.classItem.active ? 'Desativar turma' : 'Reativar turma'
        }
        onClose={close}
        data-testid="class-management-toggle-modal"
      >
        {dialog.kind === 'toggle' && (
          <ActionForm
            action={(formData) => {
              formData.set('classId', dialog.classItem.id)
              formData.set('active', String(!dialog.classItem.active))
              return run(() => toggleClassActiveAction(formData))
            }}
            className="flex flex-col gap-base"
          >
            <p className="text-on-surface">
              {dialog.classItem.active ? (
                <>
                  <strong>{dialog.classItem.name}</strong> deixa de aparecer nas listas de chamada e
                  não recebe novas matrículas.
                </>
              ) : (
                <>
                  <strong>{dialog.classItem.name}</strong> volta a aparecer e a receber matrículas.
                </>
              )}
            </p>

            {error !== undefined && (
              <Alert data-testid="class-management-error-2">{error}</Alert>
            )}

            <div className="flex gap-tight">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={close}
                data-testid="class-management-toggle-cancel-button"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant={dialog.classItem.active ? 'danger' : 'accent'}
                fullWidth
                disabled={isPending}
                data-testid="class-management-toggle-confirm-button"
              >
                {isPending ? 'Salvando…' : dialog.classItem.active ? 'Desativar' : 'Reativar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  )
}

