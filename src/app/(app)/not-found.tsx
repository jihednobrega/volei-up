import Link from 'next/link'

/**
 * =============================================================================
 * REGISTRO NÃO ENCONTRADO — dentro da área autenticada
 * =============================================================================
 *
 * `notFound()` é chamado de cinco pontos do sistema: turma inexistente
 * (`classes/[id]`), aluno inexistente (`students/[id]`), e três casos da lista
 * de chamada — dia inválido, turma de outro professor, turma inexistente.
 *
 * Até agora os cinco caíam na tela padrão do Next, **em inglês** ("This page
 * could not be found"), sem cabeçalho e sem caminho de volta — dentro de um
 * produto declarado `lang="pt-BR"` por decisão registrada no layout raiz.
 *
 * ⚠️ A menção a "outra unidade" não é enfeite de copy.
 *
 * As consultas são escopadas por filial: `findClassById(scope)` devolve `null`
 * tanto para uma turma que não existe quanto para uma que existe em outra
 * unidade. Do ponto de vista de quem procura, os dois casos são
 * indistinguíveis — e dizer isso evita que o dono conclua que perdeu o
 * registro quando só está com a filial errada selecionada.
 *
 * Esta tela fica dentro do layout autenticado, então o cabeçalho e a navegação
 * continuam disponíveis: sair daqui não exige o botão de voltar do navegador.
 * =============================================================================
 */

export default function AppNotFound() {
  return (
    <div
      className="mx-auto flex w-full max-w-[40rem] flex-col gap-loose"
      data-testid="app-not-found"
    >
      <header className="flex flex-col gap-tight">
        <h1 className="text-title font-bold text-on-surface">Não encontramos este registro</h1>
        <p className="text-on-surface-muted">
          Ele pode ter sido removido, ou pertencer a outra unidade da escola.
        </p>
      </header>

      <div className="flex flex-col gap-snug rounded-card border border-border bg-surface p-4 shadow-raised">
        <p className="text-on-surface">O que costuma explicar isso:</p>

        <ul className="flex list-disc flex-col gap-hair pl-5 text-on-surface-muted">
          <li>O aluno ou a turma foi removido do sistema.</li>
          <li>O endereço veio de um link antigo, salvo antes da remoção.</li>
          <li>
            O registro é de outra unidade — troque a unidade no topo da tela e procure de novo.
          </li>
        </ul>
      </div>

      <div className="flex flex-wrap gap-tight">
        <Link
          href="/"
          className="flex min-h-touch items-center rounded-control bg-primary px-4 font-medium text-on-primary transition-colors hover:bg-brand-600"
          data-testid="app-not-found-home-link"
        >
          Voltar ao início
        </Link>

        <Link
          href="/students"
          className="flex min-h-touch items-center rounded-control border border-border-strong px-4 font-medium text-on-surface transition-colors hover:bg-surface-muted"
          data-testid="app-not-found-students-link"
        >
          Ver alunos
        </Link>
      </div>
    </div>
  )
}
