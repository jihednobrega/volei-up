'use client'

/**
 * Gestão de acessos — US-02, RN-24 a RN-29.
 *
 * ⚠️ Toda ação confirma antes de executar, com o **nome do alvo em
 * destaque**. O dono opera em movimento, com uma mão — toque acidental é
 * cenário real, não hipótese (RNF-05, NFR-52).
 */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { Role } from '@prisma/client'
import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  createTeacherAction,
  resetTeacherPasswordAction,
  toggleUserActiveAction,
} from '@/lib/actions/users'

interface UserRow {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly role: Role
  readonly active: boolean
}

interface BranchOption {
  readonly id: string
  readonly name: string
}

interface UserManagementProps {
  readonly users: readonly UserRow[]
  readonly branches: readonly BranchOption[]
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'create' }
  | { readonly kind: 'reset'; readonly user: UserRow }
  | { readonly kind: 'toggle'; readonly user: UserRow }

const ROLE_LABEL: Record<Role, string> = {
  OWNER: 'Administrador',
  TEACHER: 'Professor',
}

export function UserManagement({ users, branches }: UserManagementProps) {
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
    <div className="flex flex-col gap-5" data-testid="user-management">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-on-surface">Acessos</h1>
        <Button
          type="button"
          variant="accent"
          onClick={() => setDialog({ kind: 'create' })}
          data-testid="user-management-new-button"
        >
          Novo professor
        </Button>
      </div>

      {users.length === 0 ? (
        <EmptyState
          title="Nenhum professor cadastrado ainda"
          description="Cadastre um professor para que ele possa ver as turmas dele."
          data-testid="user-management-empty"
        />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="user-management-list">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4"
              data-testid={`user-management-row-${user.id}`}
            >
              <div className="flex flex-col gap-0.5">
                <p className="font-medium text-on-surface">
                  {user.name}
                  {!user.active && (
                    <span className="ml-2 rounded bg-surface-muted px-2 py-0.5 text-xs text-on-surface-muted">
                      inativo
                    </span>
                  )}
                </p>
                <p className="text-sm text-on-surface-muted">{user.email}</p>
                <p className="text-sm text-on-surface-muted">{ROLE_LABEL[user.role]}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {user.role === 'TEACHER' && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDialog({ kind: 'reset', user })}
                    data-testid={`user-management-reset-button-${user.id}`}
                  >
                    Redefinir senha
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialog({ kind: 'toggle', user })}
                  data-testid={`user-management-toggle-button-${user.id}`}
                >
                  {user.active ? 'Desativar' : 'Reativar'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ---- Cadastro ---- */}
      <Modal
        open={dialog.kind === 'create'}
        title="Novo professor"
        onClose={close}
        data-testid="user-management-create-modal"
      >
        <ActionForm
          action={(formData) => run(() => createTeacherAction(formData))}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field
            label="Nome"
            name="name"
            required
            disabled={isPending}
            data-testid="user-management-create-name-input"
          />
          <Field
            label="E-mail"
            name="email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            required
            disabled={isPending}
            data-testid="user-management-create-email-input"
          />
          <Field
            label="Senha inicial"
            name="initialPassword"
            type="password"
            required
            disabled={isPending}
            hint="O professor será obrigado a trocar esta senha no primeiro acesso."
            data-testid="user-management-create-password-input"
          />

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-on-surface">Unidades</legend>
            {branches.map((branch) => (
              <label key={branch.id} className="flex min-h-touch items-center gap-2">
                <input
                  type="checkbox"
                  name="branchIds"
                  value={branch.id}
                  defaultChecked={branches.length === 1}
                  className="size-5"
                  data-testid={`user-management-create-branch-${branch.id}`}
                />
                <span className="text-on-surface">{branch.name}</span>
              </label>
            ))}
          </fieldset>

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
            data-testid="user-management-create-submit-button"
          >
            {isPending ? 'Salvando…' : 'Cadastrar'}
          </Button>
        </ActionForm>
      </Modal>

      {/* ---- Redefinição de senha ---- */}
      <Modal
        open={dialog.kind === 'reset'}
        title="Redefinir senha"
        onClose={close}
        data-testid="user-management-reset-modal"
      >
        {dialog.kind === 'reset' && (
          <ActionForm
            action={(formData) => {
              formData.set('userId', dialog.user.id)
              return run(() => resetTeacherPasswordAction(formData))
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <p className="text-on-surface">
              Definir uma senha temporária para <strong>{dialog.user.name}</strong>.
            </p>

            <Field
              label="Senha temporária"
              name="temporaryPassword"
              type="password"
              required
              disabled={isPending}
              hint="Ele será obrigado a trocá-la no próximo acesso."
              data-testid="user-management-reset-password-input"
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
              data-testid="user-management-reset-submit-button"
            >
              {isPending ? 'Salvando…' : 'Redefinir'}
            </Button>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Ativação e desativação ---- */}
      <Modal
        open={dialog.kind === 'toggle'}
        title={dialog.kind === 'toggle' && dialog.user.active ? 'Desativar acesso' : 'Reativar acesso'}
        onClose={close}
        data-testid="user-management-toggle-modal"
      >
        {dialog.kind === 'toggle' && (
          <ActionForm
            action={(formData) => {
              formData.set('userId', dialog.user.id)
              formData.set('active', String(!dialog.user.active))
              return run(() => toggleUserActiveAction(formData))
            }}
            className="flex flex-col gap-4"
          >
            <p className="text-on-surface">
              {dialog.user.active ? (
                <>
                  <strong>{dialog.user.name}</strong> deixará de conseguir entrar no sistema. O
                  histórico dele é preservado.
                </>
              ) : (
                <>
                  <strong>{dialog.user.name}</strong> voltará a conseguir entrar no sistema.
                </>
              )}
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
                data-testid="user-management-toggle-cancel-button"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant={dialog.user.active ? 'danger' : 'accent'}
                fullWidth
                disabled={isPending}
                data-testid="user-management-toggle-confirm-button"
              >
                {isPending ? 'Salvando…' : dialog.user.active ? 'Desativar' : 'Reativar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  )
}

