'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { Button } from '@/components/ui/Button'
import { SearchField } from '@/components/ui/SearchField'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { useConfirmation } from '@/lib/use-confirmation'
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
  const [confirmation, notify] = useConfirmation()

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
    <div className="flex flex-col gap-loose" data-testid="student-management">
      <PageHeader
        title="Alunos"
        action={
          <Button
            type="button"
            variant="accent"
            onClick={() => setDialog({ kind: 'create' })}
            data-testid="student-management-new-button"
          >
            Novo aluno
          </Button>
        }
      />

      <div className="flex flex-col gap-tight">
        <SearchField
          label="Buscar por nome"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Comece a digitar"
          data-testid="student-management-search-input"
        />

        {/*
          O `<label>` envolve o checkbox de propósito: o alvo clicável passa a
          ser a linha inteira de 44px, não a caixa de 20px. É o que mantém o
          NFR-47 depois que a regra global de altura mínima deixou de deformar
          checkboxes.
        */}
        <label className="flex min-h-touch items-center gap-tight text-sm text-on-surface">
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

      {confirmation !== null && (
        <Alert tone="success" data-testid="student-management-confirmation">{confirmation}</Alert>
      )}

      {error !== undefined && dialog.kind === 'none' && (
        <Alert data-testid="student-management-error">{error}</Alert>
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
        <ul className="flex flex-col gap-tight" data-testid="student-management-list">
          {visible.map((student) => (
            <Card
              as="li"
              row
              key={student.id}
              data-testid={`student-management-row-${student.id}`}
            >
              {/* U3 — o nome leva à ficha, onde estão o histórico e a
                  situação por mês (US-06). */}
              <Link
                href={`/students/${student.id}`}
                className="flex items-center gap-snug md:min-w-0 md:flex-1"
                data-testid={`student-management-profile-link-${student.id}`}
              >
                <Avatar name={student.name} data-testid={`student-management-avatar-${student.id}`} />
                <span className="flex flex-col gap-0.5 md:flex-row md:items-baseline md:gap-snug">
                  <span className="text-body font-medium text-on-surface">
                    {student.name}
                    {!student.active && (
                      <Badge className="ml-2" data-testid="student-management-badge">inativo</Badge>
                    )}
                  </span>
                  <span className="text-sm text-on-surface-muted">
                    {ageOn(student.birthDate, new Date())} anos
                  </span>
                </span>
              </Link>

              {/*
                ⚠️ "Matricular" é `ghost`, não `accent`, e isso é deliberado.

                O coral é reservado à ação principal da tela (globals.css:18).
                Repetido em cada linha, ele deixava oito botões coral visíveis
                de uma vez — sete aqui mais o "Novo aluno" — e o olho perdia a
                referência de onde está a ação primária.

                Além disso, "Matricular" não é mais importante que "Editar"
                para um aluno específico: são três caminhos equivalentes. Quem
                dita a hierarquia é a tela, e a tela é de consulta e cadastro.
              */}
              <div className="flex flex-wrap gap-tight md:shrink-0 md:flex-nowrap">
                {student.active && (
                  <Button
                    type="button"
                    variant="ghost"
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
                    onClick={() => run(() => reactivateStudentAction(student.id), ` voltou a ficar ativo.`)}
                    data-testid={`student-management-reactivate-button-${student.id}`}
                  >
                    Reativar
                  </Button>
                )}
              </div>
            </Card>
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
        <ActionForm action={(formData) => run(() => createStudentAction(formData), 'Aluno cadastrado.')} noValidate>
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
            action={(formData) => run(() => updateStudentAction(dialog.student.id, formData), 'Dados do aluno atualizados.')}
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
              return run(() => deactivateStudentAction(formData), 'Aluno inativado. O histórico de pagamentos foi preservado.')
            }}
            className="flex flex-col gap-base"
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
              <Alert data-testid="student-management-error-2">{error}</Alert>
            )}

            <div className="flex gap-tight">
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

