'use client'

/**
 * Gestão de unidades — US-21, RN-46 a RN-49.
 *
 * ⚠️ Esta tela só é alcançável pelo dono. Com uma única unidade ela continua
 * existindo — o dono precisa poder cadastrar a segunda —, mas o **seletor no
 * cabeçalho** não aparece até haver duas (RN-47). São coisas distintas:
 * gerenciar unidades e alternar entre elas.
 */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import {
  createBranchAction,
  toggleBranchActiveAction,
  updateBranchAction,
} from '@/lib/actions/branches'

interface BranchRow {
  readonly id: string
  readonly name: string
  readonly active: boolean
}

type Dialog =
  | { readonly kind: 'none' }
  | { readonly kind: 'create' }
  | { readonly kind: 'rename'; readonly branch: BranchRow }
  | { readonly kind: 'toggle'; readonly branch: BranchRow }

export function BranchManagement({ branches }: { branches: readonly BranchRow[] }) {
  const router = useRouter()
  const [dialog, setDialog] = useState<Dialog>({ kind: 'none' })
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const activeCount = branches.filter((branch) => branch.active).length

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
    <div className="flex flex-col gap-5" data-testid="branch-management">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-on-surface">Unidades</h1>
        <Button
          type="button"
          variant="accent"
          onClick={() => setDialog({ kind: 'create' })}
          data-testid="branch-management-new-button"
        >
          Nova unidade
        </Button>
      </div>

      {activeCount === 1 && (
        <p
          className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-on-surface-muted"
          data-testid="branch-management-single-notice"
        >
          A escola tem uma unidade. Enquanto for assim, ela não aparece nas telas do dia a dia —
          o sistema funciona como se o recurso não existisse.
        </p>
      )}

      <ul className="flex flex-col gap-2" data-testid="branch-management-list">
        {branches.map((branch) => (
          <li
            key={branch.id}
            className="flex flex-col gap-3 rounded-xl border border-border p-4"
            data-testid={`branch-management-row-${branch.id}`}
          >
            <p className="font-medium text-on-surface">
              {branch.name}
              {!branch.active && (
                <span className="ml-2 rounded bg-surface-muted px-2 py-0.5 text-xs text-on-surface-muted">
                  inativa
                </span>
              )}
            </p>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialog({ kind: 'rename', branch })}
                data-testid={`branch-management-rename-button-${branch.id}`}
              >
                Renomear
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialog({ kind: 'toggle', branch })}
                data-testid={`branch-management-toggle-button-${branch.id}`}
              >
                {branch.active ? 'Desativar' : 'Reativar'}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {/* ---- Cadastro ---- */}
      <Modal
        open={dialog.kind === 'create'}
        title="Nova unidade"
        onClose={close}
        data-testid="branch-management-create-modal"
      >
        <ActionForm
          action={(formData) => run(() => createBranchAction(formData))}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field
            label="Nome da unidade"
            name="name"
            required
            disabled={isPending}
            hint="Por exemplo: Unidade Centro."
            data-testid="branch-management-create-name-input"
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
            data-testid="branch-management-create-submit-button"
          >
            {isPending ? 'Salvando…' : 'Cadastrar'}
          </Button>
        </ActionForm>
      </Modal>

      {/* ---- Renomear ---- */}
      <Modal
        open={dialog.kind === 'rename'}
        title="Renomear unidade"
        onClose={close}
        data-testid="branch-management-rename-modal"
      >
        {dialog.kind === 'rename' && (
          <ActionForm
            action={(formData) => {
              formData.set('branchId', dialog.branch.id)
              return run(() => updateBranchAction(formData))
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <Field
              label="Nome da unidade"
              name="name"
              defaultValue={dialog.branch.name}
              required
              disabled={isPending}
              data-testid="branch-management-rename-name-input"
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
              data-testid="branch-management-rename-submit-button"
            >
              {isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </ActionForm>
        )}
      </Modal>

      {/* ---- Ativação e desativação ---- */}
      <Modal
        open={dialog.kind === 'toggle'}
        title={
          dialog.kind === 'toggle' && dialog.branch.active
            ? 'Desativar unidade'
            : 'Reativar unidade'
        }
        onClose={close}
        data-testid="branch-management-toggle-modal"
      >
        {dialog.kind === 'toggle' && (
          <ActionForm
            action={(formData) => {
              formData.set('branchId', dialog.branch.id)
              formData.set('active', String(!dialog.branch.active))
              return run(() => toggleBranchActiveAction(formData))
            }}
            className="flex flex-col gap-4"
          >
            <p className="text-on-surface">
              {dialog.branch.active ? (
                <>
                  <strong>{dialog.branch.name}</strong> deixará de aparecer para novos cadastros.
                  Os dados existentes são preservados.
                </>
              ) : (
                <>
                  <strong>{dialog.branch.name}</strong> voltará a ficar disponível.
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
                data-testid="branch-management-toggle-cancel-button"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant={dialog.branch.active ? 'danger' : 'accent'}
                fullWidth
                disabled={isPending}
                data-testid="branch-management-toggle-confirm-button"
              >
                {isPending ? 'Salvando…' : dialog.branch.active ? 'Desativar' : 'Reativar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  )
}

