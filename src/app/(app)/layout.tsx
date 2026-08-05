import { requireUser } from '@/lib/auth'
import { findBranchesOfUser } from '@/lib/db/branches'
import { requiresBranchSelection } from '@/lib/domain/branch'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { AppHeader } from '@/components/app/AppHeader'

/**
 * Layout da área autenticada.
 *
 * A guarda é chamada aqui, e novamente dentro de cada ação. Não é
 * redundância desnecessária: esta protege a renderização da página, aquelas
 * protegem as operações (PS-01, camadas 2 e 3).
 */

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const chosenBranch = await readActiveBranchCookie()
  const { user, scope } = await requireUser(chosenBranch)

  const branches = await findBranchesOfUser(user.id)

  return (
    <div className="flex min-h-dvh flex-col">
      {/*
        SC 2.4.1 (nível A). Antes não existia: quem navega por teclado
        percorria o cabeçalho inteiro — até seis links, seletor de filial e
        "Sair" — em TODA página, antes de alcançar o conteúdo.

        Invisível até receber foco; a partir daí, um alvo real.
      */}
      <a
        href="#conteudo"
        className="sr-only rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:flex focus:min-h-touch focus:items-center"
        data-testid="app-skip-to-content"
      >
        Pular para o conteúdo
      </a>

      <AppHeader
        userName={user.name}
        role={user.role}
        branches={branches}
        activeBranchId={scope.active}
        // RN-47: com uma única filial, o seletor não é renderizado.
        showBranchSelector={requiresBranchSelection(scope.allowed)}
      />

      {/* pb generoso no celular: o polegar alcança a metade inferior da tela,
          e as ações principais ficam ali (NFR-46). No desktop isso é apenas
          rolagem morta, então cai a partir de md. */}
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-24 lg:max-w-[78rem] md:pb-8"
      >
        {children}
      </main>
    </div>
  )
}
