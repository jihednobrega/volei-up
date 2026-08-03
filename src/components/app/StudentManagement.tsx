'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { StudentForm } from './StudentForm'
import { EnrollmentModal, type EnrollableClass } from './EnrollmentModal'
import {
  createStudentAction,
  deactivateStudentAction,
  getStudentAction,
  reactivateStudentAction,
  updateStudentAction,
} from '@/lib/actions/students'
import { ageOn } from '@/lib/domain/student'
import type { StudentDetail, StudentListItem } from '@/lib/db/students'

/**
 * =============================================================================
 * ALUNOS — US-04, US-05, US-09
 * =============================================================================
 *
 * ⚠️ **A busca filtra em memória, sem ida ao servidor.**
 *
 * A escola tem dezenas de alunos, não milhares. Carregar a lista inteira uma
 * vez e filtrar no aparelho é mais rápido do que uma consulta por tecla
 * digitada — e continua funcionando no 4G instável da quadra, que é onde o
 * dono realmente usa isto.
 *
 * Se um dia a escola crescer a ponto de a lista pesar, `searchStudentsAction`
 * já existe e faz a busca no banco. A troca é de uma linha.
 *
 * ⚠️ **Não existe exclusão de aluno** (RN-61). Só inativação. Excluir apagaria
 * os pagamentos dele de meses já fechados — um total que o cliente conferiu
 * mudaria depois de conferido.
 * =============================================================================
 */

interface StudentManagementProps {
  readonly students: readonly StudentListItem[]
  readonly classes: readonly EnrollableClass[]
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'create' }
  | { readonly kind: 'edit'; readonly student: StudentDetail }
  | { readonly kind: 'deactivate'; readonly student: StudentListItem }
  | { readonly kind: 'enroll'; readonly student: StudentListItem }

export function StudentManagement({ students, classes }: StudentManagementProps) {
  const router = useRouter()
  const [dialog, setDialog] = useState<Dialog>({ kind: 'none' })
  const [term, setTerm] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const visible = useMemo(() => {
    const normalized = normalize(term)

    return students.filter((student) => {
      if (!student.active && !showInactive) return false
      if (normalized === '') return true
      return normalize(student.name).includes(normalized)
    })
  }, [students, term, showInactive])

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

  function openEdit(id: string) {
    setError(undefined)
    startTransition(async () => {
      const result = await getStudentAction(id)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setDialog({ kind: 'edit', student: result.data })
    })
  }

  return (
    <div className="flex flex-col gap-5" data-testid="student-management">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-on-surface">Alunos</h1>
        <Button
          type="button"
          variant="accent"
          onClick={() => setDialog({ kind: 'create' })}
          data-testid="student-management-new-button"
        >
          Novo aluno
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="student-search" className="text-sm font-medium text-on-surface">
          Buscar por nome
        </label>
        <input
          id="student-search"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Comece a digitar"
          autoComplete="off"
          className="min-h-touch w-full rounded-lg border border-border-strong bg-surface px-3 text-base text-on-surface placeholder:text-brand-300"
          data-testid="student-management-search-input"
        />

        <label className="flex min-h-touch items-center gap-2 text-sm text-on-surface">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(event) => setShowInactive(event.target.checked)}
            className="size-5"
            data-testid="student-management-show-inactive-checkbox"
          />
          Mostrar alunos inativos
        </label>
      </div>

      {error !== undefined && dialog.kind === 'none' && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <EmptyState
          title={term.trim() === '' ? 'Nenhum aluno cadastrado ainda' : 'Nenhum aluno encontrado'}
          description={
            term.trim() === ''
              ? 'Cadastre o primeiro aluno para poder matriculá-lo numa turma.'
              : 'Confira a escrita do nome ou marque a opção de mostrar inativos.'
          }
          data-testid="student-management-empty"
        />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="student-management-list">
          {visible.map((student) => (
            <li
              key={student.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4"
              data-testid={`student-management-row-${student.id}`}
            >
              {/* U3 — o nome leva à ficha, onde estão o histórico e a
                  situação por mês (US-06). */}
              <Link
                href={`/students/${student.id}`}
                className="flex flex-col gap-0.5"
                data-testid={`student-management-profile-link-${student.id}`}
              >
                <span className="text-lg font-medium text-on-surface">
                  {student.name}
                  {!student.active && (
                    <span className="ml-2 rounded bg-surface-muted px-2 py-0.5 text-xs text-on-surface-muted">
                      inativo
                    </span>
                  )}
                </span>
                <span className="text-sm text-on-surface-muted">
                  {ageOn(student.birthDate, new Date())} anos
                </span>
              </Link>

              <div className="flex flex-wrap gap-2">
                {student.active && (
                  <Button
                    type="button"
                    variant="accent"
                    onClick={() => setDialog({ kind: 'enroll', student })}
                    data-testid={`student-management-enroll-button-${student.id}`}
                  >
                    Matricular
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => openEdit(student.id)}
                  data-testid={`student-management-edit-button-${student.id}`}
                >
                  Editar
                </Button>

                {student.active ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDialog({ kind: 'deactivate', student })}
                    data-testid={`student-management-deactivate-button-${student.id}`}
                  >
                    Inativar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => run(() => reactivateStudentAction(student.id))}
                    data-testid={`student-management-reactivate-button-${student.id}`}
                  >
                    Reativar
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ---- Cadastro ---- */}
      <Modal
        open={dialog.kind === 'create'}
        title="Novo aluno"
        onClose={close}
        data-testid="student-management-create-modal"
      >
        <ActionForm action={(formData) => run(() => createStudentAction(formData))} noValidate>
          <StudentForm
            error={error}
            isPending={isPending}
            submitLabel="Cadastrar"
            data-testid="student-management-create-form"
          />
        </ActionForm>
      </Modal>

      {/* ---- Edição ---- */}
      <Modal
        open={dialog.kind === 'edit'}
        title="Editar aluno"
        onClose={close}
        data-testid="student-management-edit-modal"
      >
        {dialog.kind === 'edit' && (
          <ActionForm
            action={(formData) => run(() => updateStudentAction(dialog.student.id, formData))}
            noValidate
          >
            <StudentForm
              student={dialog.student}
              error={error}
              isPending={isPending}
              submitLabel="Salvar"
              data-testid="student-management-edit-form"
            />
          </ActionForm>
        )}
      </Modal>

      {/* ---- Inativação ---- */}
      <Modal
        open={dialog.kind === 'deactivate'}
        title="Inativar aluno"
        onClose={close}
        data-testid="student-management-deactivate-modal"
      >
        {dialog.kind === 'deactivate' && (
          <ActionForm
            action={(formData) => {
              formData.set('studentId', dialog.student.id)
              return run(() => deactivateStudentAction(formData))
            }}
            className="flex flex-col gap-4"
          >
            <p className="text-on-surface">
              <strong>{dialog.student.name}</strong> sai das listas de chamada e as matrículas dele
              são encerradas.
            </p>

            {/*
              RN-61 dita neste texto: o histórico financeiro permanece. O dono
              precisa saber que não está apagando nada — senão hesita, e a
              lista de chamada fica cheia de quem já saiu.
            */}
            <p className="text-sm text-on-surface-muted">
              O histórico de pagamentos é preservado e continua nos relatórios dos meses já
              fechados. É possível reativar depois.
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
                data-testid="student-management-deactivate-cancel-button"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="danger"
                fullWidth
                disabled={isPending}
                data-testid="student-management-deactivate-confirm-button"
              >
                {isPending ? 'Salvando…' : 'Inativar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Matrícula ---- */}
      {dialog.kind === 'enroll' && (
        <EnrollmentModal
          open
          student={dialog.student}
          classes={classes}
          onClose={close}
          onEnrolled={() => {
            close()
            router.refresh()
          }}
        />
      )}
    </div>
  )
}

/**
 * Ignora acento e caixa: o dono digita "joao" e o cadastro tem "João".
 *
 * `\p{Diacritic}` em vez da faixa de marcas combinantes escrita à mão: os
 * caracteres dessa faixa são invisíveis no editor, e um deles apagado por
 * engano quebraria a busca sem deixar rastro em revisão alguma.
 */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

