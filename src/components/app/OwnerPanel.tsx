import { Plus } from 'lucide-react'
import { LinkButton } from '@/components/ui/LinkButton'
import { DueTodayList } from './DueTodayList'
import { OverdueList } from './OverdueList'
import type { DelinquentEntry, DueToday } from '@/lib/actions/reports'

/**
 * Painel do dono — US-19, decisão Q8=A.
 *
 * A tela cresceu unidade a unidade, e esta é a forma final:
 *
 *   1º  vencimentos de hoje    — muda todo dia e exige ação hoje
 *   2º  atrasados              — o que já devia ter sido resolvido e não foi
 *   3º  lançar pagamento       — a ação mais frequente
 *
 * ⚠️ A ordem não é hierarquia de importância, é de **frequência de mudança**.
 * O resumo do mês é mais "interessante", e ficaria acima numa tela pensada
 * para impressionar. Ele é consultado uma vez por semana; os vencimentos, todo
 * dia — e empurrá-los para baixo faria o dono rolar a tela para fazer a única
 * coisa que o dia exige.
 *
 * ⚠️ Sem seção de "Atalhos". "Despesas" era o único item que sobrava aqui, e
 * agora tem página própria na navegação persistente (`RoleNavigation.tsx`) —
 * repeti-lo aqui também seria o mesmo link em dois lugares, não conveniência.
 */

interface OwnerPanelProps {
  readonly dues: readonly DueToday[]
  readonly referenceMonth: string
  readonly overdue: readonly DelinquentEntry[]
}

export function OwnerPanel({ dues, referenceMonth, overdue }: OwnerPanelProps) {
  return (
    <div className="flex flex-col gap-section" data-testid="owner-panel">
      <section className="flex flex-col gap-snug" aria-labelledby="dues-heading">
        <h2 id="dues-heading" className="text-section font-bold text-on-surface">
          Vencimentos de hoje
        </h2>

        <DueTodayList dues={dues} referenceMonth={referenceMonth} />
      </section>

      <section className="flex flex-col gap-snug" aria-labelledby="overdue-heading">
        <h2 id="overdue-heading" className="text-section font-bold text-on-surface">
          Atrasados
        </h2>

        <OverdueList overdue={overdue} />
      </section>

      {/*
        Toque 1 dos três da US-14. Pílula flutuante com ícone "+", não um
        `LinkButton` de largura total dentro do fluxo — é a ação mais
        frequente da tela, e um FAB fica sempre alcançável pelo polegar sem
        disputar espaço com o resto do painel. `bottom-24` no mobile limpa a
        barra de atalhos do rodapé (`BottomNav`); no desktop, sem essa barra,
        `lg:bottom-6` basta.
      */}
      <LinkButton
        href="/payments/new"
        variant="accent"
        data-testid="owner-panel-payment-shortcut"
        className="fixed right-4 bottom-24 z-10 shadow-raised lg:right-6 lg:bottom-6"
      >
        <Plus size={20} aria-hidden="true" />
        Lançar pagamento
      </LinkButton>
    </div>
  )
}
