import { LinkButton } from '@/components/ui/LinkButton'
import { DueTodayList } from './DueTodayList'
import type { DueToday } from '@/lib/actions/reports'

/**
 * Painel do dono — US-19, decisão Q8=A.
 *
 * A tela cresceu unidade a unidade, e esta é a forma final:
 *
 *   1º  vencimentos de hoje    — muda todo dia e exige ação hoje
 *   2º  lançar pagamento       — a ação mais frequente
 *   3º  demais atalhos         — consulta, não tarefa
 *
 * ⚠️ A ordem não é hierarquia de importância, é de **frequência de mudança**.
 * O resumo do mês é mais "interessante", e ficaria acima numa tela pensada
 * para impressionar. Ele é consultado uma vez por semana; os vencimentos, todo
 * dia — e empurrá-los para baixo faria o dono rolar a tela para fazer a única
 * coisa que o dia exige.
 */

interface OwnerPanelProps {
  readonly dues: readonly DueToday[]
  readonly referenceMonth: string
}

export function OwnerPanel({ dues, referenceMonth }: OwnerPanelProps) {
  return (
    <div className="flex flex-col gap-section" data-testid="owner-panel">
      <section className="flex flex-col gap-3" aria-labelledby="dues-heading">
        <h2 id="dues-heading" className="text-section font-bold text-on-surface">
          Vencimentos de hoje
        </h2>

        <DueTodayList dues={dues} referenceMonth={referenceMonth} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="shortcuts-heading">
        <h2 id="shortcuts-heading" className="text-section font-bold text-on-surface">
          Atalhos
        </h2>

        {/*
          Toque 1 dos três da US-14: sozinho, em largura total, com a variante
          de destaque. O dono está em pé, com o pai do aluno esperando — este
          botão não pode disputar atenção com "gerenciar acessos".
        */}
        <LinkButton href="/payments/new" variant="accent" fullWidth data-testid="owner-panel-payment-shortcut">
          Lançar pagamento
        </LinkButton>

        <div className="flex flex-wrap gap-2">
          {[
            { href: '/reports', label: 'Relatórios', testId: 'owner-panel-reports-link' },
            { href: '/expenses', label: 'Despesas', testId: 'owner-panel-expenses-link' },
            { href: '/students', label: 'Alunos', testId: 'owner-panel-students-link' },
            { href: '/classes', label: 'Turmas', testId: 'owner-panel-classes-link' },
            { href: '/users', label: 'Acessos', testId: 'owner-panel-users-link' },
            { href: '/branches', label: 'Unidades', testId: 'owner-panel-branches-link' },
          ].map((item) => (
            <LinkButton key={item.href} href={item.href} variant="ghost" data-testid={item.testId}>
              {item.label}
            </LinkButton>
          ))}
        </div>
      </section>
    </div>
  )
}
