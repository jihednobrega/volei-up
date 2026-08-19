import { requireUser } from '@/lib/auth'
import { findBranchesOfUser } from '@/lib/db/branches'
import { requiresBranchSelection } from '@/lib/domain/branch'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { isPreviewingAsTeacher } from '@/lib/actions/view-as'
import { AppHeader } from '@/components/app/AppHeader'
import { BottomNav } from '@/components/app/BottomNav'
import { Sidebar } from '@/components/app/Sidebar'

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

  // Pré-visualização do dono (US-19) — troca só a CASCA (menus, tela
  // inicial). A autorização de cada ação continua lendo `user.role`, o papel
  // real do banco, nunca este valor. Ver `lib/actions/view-as.ts`.
  const previewingAsTeacher = user.role === 'OWNER' && (await isPreviewingAsTeacher())
  const displayRole = previewingAsTeacher ? 'TEACHER' : user.role

  // O professor tem uma única rota alcançável ('/') — uma barra de atalhos
  // com um destino só não é atalho, é decoração. Some por papel, não por
  // espaço: se um dia o professor ganhar uma segunda rota, esta condição
  // volta a mostrar a barra para ele (junto com o botão de menu em
  // `AppHeader.tsx`, escondido pelo mesmo motivo).
  const showBottomNav = displayRole !== 'TEACHER'

  return (
    // ⚠️ `h-dvh overflow-hidden`, não `min-h-dvh`: quem rola é só `<main>`
    // logo abaixo, não a página inteira. Sidebar e cabeçalho ficam fixos —
    // sem isso os dois rolariam para fora de vista junto com o conteúdo.
    <div className="flex h-dvh flex-col overflow-hidden lg:flex-row">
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

      {/*
        Coluna lateral marinha do desktop — arquétipo "Mesa" (C.4). Some
        abaixo de `lg`, onde o mesmo papel é do cabeçalho fixo em
        `AppHeader.tsx`. `h-full` para preencher a altura toda da viewport,
        já que o container pai não rola mais.
      */}
      <Sidebar role={displayRole} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader
          userName={user.name}
          role={displayRole}
          canPreviewAsTeacher={user.role === 'OWNER'}
          previewingAsTeacher={previewingAsTeacher}
          branches={branches}
          activeBranchId={scope.active}
          // RN-47: com uma única filial, o seletor não é renderizado.
          showBranchSelector={requiresBranchSelection(scope.allowed)}
        />

        {/* pb generoso no celular: o polegar alcança a metade inferior da tela,
            e as ações principais ficam ali (NFR-46). No desktop isso é apenas
            rolagem morta, então cai a partir de md. Só esta área rola.
            Sem barra de rodapé (professor), não há o que reservar embaixo. */}
        <main
          id="conteudo"
          tabIndex={-1}
          className={[
            'mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-6 lg:max-w-[78rem]',
            showBottomNav ? 'pb-24 md:pb-8' : '',
          ].join(' ')}
        >
          {children}
        </main>

        {showBottomNav && <BottomNav role={displayRole} />}
      </div>
    </div>
  )
}
