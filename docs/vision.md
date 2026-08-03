# Vision — Sistema de Gestão da Escola de Vôlei UP

> Documento de entrada para o workflow AI-DLC.
> Status: rascunho para validação com o cliente.
> Última atualização: 2026-07-31 (revisão 2 — após contexto do cliente)

---

## 1. Resumo executivo

A Escola de Vôlei UP controla hoje seus alunos, turmas e pagamentos de forma manual e
dispersa. Não há registro estruturado de quem está matriculado, em qual turma, em quais
dias treina, quanto pagou e quando vence a próxima mensalidade.

Este projeto entrega um **sistema de gestão web, mobile-first**, para duas pessoas com
necessidades opostas: o **dono**, que precisa lançar pagamentos e enxergar o dinheiro da
escola de qualquer lugar pelo celular, e o **professor**, que precisa saber quem são os
alunos da aula daquele dia.

O sistema não é um site institucional. É uma ferramenta operacional de uso diário.

---

## 2. Problema

**A matrícula não cabe numa lista.** Um aluno se matricula numa turma e escolhe treinar
uma ou duas vezes por semana. Joãozinho está na Intermediária, mas só na terça; Maria está
na mesma turma, terça e quinta. Sem sistema, o professor não tem como saber quem é dele na
aula de hoje — e acaba aceitando quem aparece.

**O controle atual não se sustenta.** Hoje o dono mantém uma planilha de Excel por turma,
refeita todo mês, com nome do aluno, data do pagamento e valor. Nas palavras dele: *"desde
abril que não consigo fazer a planilha fielzinha"* — ou seja, há quatro meses o registro
financeiro deixou de ser confiável. O método não escala com a escola.

**O dinheiro não é visível.** Todo aluno paga taxa de matrícula ao entrar e mensalidade
daí em diante. Não existe somatória por turma, não existe registro de despesas e não existe
resultado. A escola não sabe quanto cada turma gera nem se o mês fechou positivo.

**O pagamento acontece fora do escritório.** O dono recebe pagamento na quadra, na rua, no
meio da semana. Se o lançamento depender de sentar no computador depois, ele não acontece.

**O vencimento passa despercebido.** Sem aviso no dia certo, a cobrança vira memória e a
inadimplência cresce em silêncio.

---

## 3. Público-alvo

| Perfil | Quem é | O que precisa | Contexto de uso |
| ------ | ------ | ------------- | --------------- |
| **Dono / administrador** | Dono da escola. Pouca familiaridade com sistemas. | Cadastrar alunos e turmas, lançar pagamentos, registrar despesas, ver relatório por turma, avisar vencimentos. | **Celular, em movimento.** Cenário principal. |
| **Professor** | Professor que dá a aula. | Ver a lista da sua turma no dia de hoje, para conferir quem é dali. **Acesso restrito a nome e turma — nada além disso.** | Celular, na quadra, antes da aula. |
| **Aluno / responsável** | Família matriculada. | Receber o aviso de vencimento. | Recebe mensagem no WhatsApp. **Não acessa o sistema no MVP** — decisão confirmada pelo cliente. |

---

## 4. Métricas de sucesso

| Métrica | Alvo | Como medir |
| ------- | ---- | ---------- |
| Lançamento em campo | Dono registra um pagamento pelo celular em menos de 30 segundos | Teste cronometrado |
| Conferência de turma | Professor abre a lista da aula do dia em até 3 toques | Teste com o professor real |
| Base migrada | 100% dos alunos ativos cadastrados | Contagem no sistema vs. lista atual |
| Visibilidade financeira | Dono responde "quanto a Intermediária gerou este mês?" em menos de 1 minuto | Teste com o dono |
| Cobrança | Vencimentos do dia avisados sem depender de memória | Uso do recurso de aviso ao longo de 1 mês |
| Adoção | Dono opera sem suporte após 1 sessão de treino | Observação nas 2 primeiras semanas |

---

## 5. Visão completa (maturidade)

**Acadêmico**
- Cadastro de alunos, turmas, professores e unidades
- Matrícula com escolha de dias de treino
- Registro de presença e histórico de frequência
- Avaliação de desempenho por aluno
- Lotação de turma e lista de espera

**Financeiro**
- Taxa de matrícula e mensalidade
- Registro de pagamentos e despesas
- Relatório de receita por turma e resultado do período
- Cobrança online (Pix, cartão, recorrência)
- Régua de inadimplência automática

**Relacionamento**
- Aviso de vencimento por WhatsApp
- Portal do aluno e do responsável
- Comunicados e avisos da escola

**Presença digital**
- Site institucional público
- Captação de leads e aula experimental
- Galeria e resultados de competições

---

## 6. MVP — o que ENTRA

> Se não está nesta tabela, não está no MVP.

### Acesso

| Item | Descrição | Por quê |
| ---- | --------- | ------- |
| Login com dois papéis | **Dono** (acesso total) e **Professor** (somente leitura) | Exigência explícita do cliente: o professor vê **apenas nome e turma**. Nada de valores, telefones ou CPF |

### Alunos e turmas

| Item | Descrição | Por quê |
| ---- | --------- | ------- |
| Cadastro de aluno | Nome, data de nascimento, contato | Base de tudo |
| Dados do responsável | **Obrigatórios se menor de 18:** nome, contato e CPF | Exigência do cliente e vínculo legal do menor |
| Cadastro de turma | Nome/nível, professor, dias da semana e horário | Estrutura a operação |
| **Matrícula com dias** | Aluno é matriculado numa turma **e escolhe em quais dias treina** (1 ou 2x por semana) | Requisito central — sem isso o sistema não resolve a dor do professor |
| **Lista da aula do dia** | Lista de alunos por turma **e dia da semana** | É o que o professor abre na quadra |

### Financeiro

| Item | Descrição | Por quê |
| ---- | --------- | ------- |
| Taxa de matrícula | Cobrada uma vez, na entrada do aluno | Modelo de cobrança da escola |
| Mensalidade | Recorrente, com data de vencimento por aluno | Receita principal |
| **Lançamento rápido de pagamento** | Registrar valor, data e forma em poucos toques no celular | O pagamento acontece fora do escritório |
| **Despesas** | Aba própria: descrição, valor, data e categoria | Sem saída não existe resultado real |
| **Relatório por turma** | Somatória de quanto cada turma gerou no período | Pedido explícito do cliente |
| Resultado do período | Receita total menos despesas | Responde "o mês fechou positivo?" |

### Cobrança

| Item | Descrição | Por quê |
| ---- | --------- | ------- |
| Vencimentos do dia | Lista de quem vence hoje | Substitui a memória do dono |
| **Aviso por link `wa.me`** | Botão que abre o WhatsApp com a mensagem já escrita para aquele aluno | Entrega o valor do aviso sem WhatsApp Business API |

### Múltiplas unidades *(acrescentado em 31/07/2026)*

| Item | Descrição | Por quê |
| ---- | --------- | ------- |
| Cadastro de unidades | A escola pode ter mais de uma unidade ou filial | Decisão de arquitetura tomada durante NFR Requirements |
| Vínculo de usuário a unidades | Cada usuário atua em uma ou mais unidades | Base do controle de acesso segmentado |
| Escopo por unidade | Alunos, turmas, matrículas e lançamentos pertencem a uma unidade | Sem isso, os dados de filiais se misturam |
| Seleção de unidade | O usuário com acesso a mais de uma alterna entre elas | Necessário para operar |
| Relatórios por unidade | Receita e resultado apurados por unidade, e consolidados | O dono precisa comparar filiais |

> ⚠️ **Registro de mudança**: este bloco **não constava do escopo original**. Foi acrescentado em
> 31/07/2026, durante o estágio de NFR Requirements, por decisão do desenvolvedor. **O cliente
> não solicitou o recurso** em nenhum momento do levantamento.
>
> **Impacto estimado: 6 a 10 dias adicionais.** Somado ao crescimento anterior de 8 a 12 dias,
> o escopo acumula 14 a 22 dias acima da base de 30 a 40 — entre 45% e 60%. Exige renegociação
> da proposta comercial **antes** do início da geração de código.

---

## 7. MVP — o que FICA DE FORA

| Item | Motivo | Fase alvo |
| ---- | ------ | --------- |
| **Site institucional público** | A urgência declarada é a gestão. A escola sobrevive hoje nas redes sociais, mas perde dinheiro na gestão todo mês. | Fase 2 |
| **Disparo automático de WhatsApp** | WhatsApp Business API exige conta comercial, provedor, aprovação de templates e custo por mensagem — semanas de burocracia fora do seu controle. O link `wa.me` entrega quase o mesmo valor com um toque. | Fase 2, se o volume justificar |
| **Registro de presença / chamada** | O professor precisa *conferir* quem é da turma, não registrar frequência. Requisito diferente e mais caro. | Fase 2 |
| Cobrança online (Pix, cartão, recorrência) | Gateway, webhooks, conciliação e responsabilidade legal. Cliente optou por registro manual. | Fase 2 |
| **Portal do aluno / responsável** | **Decisão confirmada pelo cliente:** o sistema é da escola no MVP; acesso das famílias vem depois. Evita um terceiro papel, login para famílias e exposição de histórico de pagamento a terceiros. | Fase 2 |
| Professor cadastrando alunos | Aumenta permissões e risco de erro de dado. Professor é somente leitura. | Fase 2 |
| ~~Múltiplas unidades~~ | **Movido para o MVP em 31/07/2026**, por decisão do desenvolvedor durante NFR Requirements. Ver seção 6. | — |
| Avaliação de desempenho do aluno | Valor pedagógico real, não é dor atual. | Fase 3 |
| Lista de espera e controle de lotação | Não mencionado como problema. | Fase 3 |
| Aplicativo nativo | Web app mobile-first atende. | Sem previsão |

---

## 8. Riscos

| Risco | Impacto | Mitigação |
| ----- | ------- | --------- |
| **LGPD — CPF de responsável vinculado a menor** | **Alto — exposição legal do cliente e sua.** Preocupação levantada pelo próprio cliente: *"depois vaza e eu me lasco"* | Coletar o mínimo; professor vê apenas nome e turma; restrição aplicada no servidor, não só na interface; consentimento do responsável na matrícula; política de retenção definida |
| **Adoção pelo dono, que tem pouca intimidade com tech** | Alto — sistema não usado é sistema inútil | Mobile-first de verdade; lançamento de pagamento como fluxo mais curto do produto; validar telas com ele antes de codificar |
| **Modelagem da matrícula por dia** | Alto — se modelar aluno→turma sem os dias, o sistema não resolve a dor central e refazer é caro | Tratar como invariante de arquitetura desde o primeiro design |
| **Regra de vencimento ainda indefinida** | Médio — afeta cobrança e avisos | Assumido dia fixo por aluno (caso mais complexo); confirmar com o cliente antes da modelagem |
| **Base histórica não confiável desde abril/2026** | **Alto — não há fonte de verdade sobre quem pagou o quê nos últimos ~4 meses.** Nenhum software resolve isso retroativamente | Definir uma **data de corte**: o sistema começa limpo a partir dela e o passado não é migrado. Tentar reconstruir histórico incerto contamina o financeiro novo |
| **Migração da base atual** | Médio — planilhas Excel por turma, com nome, data e valor. Cadastrar à mão desanima a adoção | Importar apenas o cadastro de alunos e turmas por planilha; o financeiro começa do zero na data de corte |
| **Contexto ainda chegando** | Médio — cliente sinalizou que trará mais informação | Congelar escopo antes da Construction; mudanças depois disso entram por troca, não por adição |
| **Cálculo financeiro incorreto** | Alto — erro em dinheiro destrói a confiança no sistema | Valores em centavos inteiros, nunca ponto flutuante; testes obrigatórios nas somatórias |

---

## 9. Questões em aberto

> Ordenadas por impacto. As três primeiras travam a modelagem.

> Nenhuma delas trava a modelagem. Serão levantadas durante a Inception.

1. Qual o nome oficial e completo da escola?
2. Quantos alunos e quantas turmas existem hoje?
3. Quais são as turmas, níveis, dias e horários reais?
4. Quais os valores de taxa de matrícula e de mensalidade 1x e 2x por semana?
5. Quantos professores existem e cada um tem login próprio?
6. Que categorias de despesa a escola precisa acompanhar?
7. Existe desconto (irmão, pagamento antecipado, bolsa)?
8. O que acontece com aluno que tranca ou sai — precisa de histórico ou basta inativar?
9. Aluno adulto (18+) dispensa totalmente os dados de responsável?
10. Qual o texto padrão da mensagem de cobrança?

## 10. Decisões já fechadas com o cliente

| Tema | Decisão |
| ---- | ------- |
| Acesso do aluno | **Fora do MVP.** Sistema é da escola; famílias entram numa fase posterior |
| Acesso do professor | Somente leitura, restrito a **nome e turma** — sem valores, telefones ou CPF |
| Registro atual | Planilha de Excel por turma e por mês (nome, data do pagamento, valor) |
| Confiabilidade do histórico | Não confiável desde abril/2026 |
| Cobrança online | Fora do MVP — registro manual de pagamento |
| Aviso de vencimento | Link `wa.me` com mensagem pronta, disparado pelo dono |
| Site institucional | Fora do MVP — fase 2 |
| Vencimento | **Dia fixo por aluno**, definido na matrícula |
| Preço da mensalidade | **Varia conforme a frequência** (1x ou 2x na semana). O valor pertence à matrícula |
| Data de corte | **Data em que a escola começar a usar o sistema.** O histórico anterior não é migrado nem reconciliado — sem responsabilidade sobre o passado |
