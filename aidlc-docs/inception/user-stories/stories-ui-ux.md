# User Stories — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — User Stories, Parte 2
**Ciclo**: Redesign de UI/UX (2º ciclo)
**Gerado em**: 2026-08-03T21:50:00Z
**Metodologia aprovada**: híbrida — jornada como eixo principal, agrupamento por persona para o
transversal · granularidade média · Given/When/Then com valor mensurável no `Then` · bloco de
verificação em tela por história · numeração `US-UI-xx` em arquivo próprio

**Total**: 11 histórias · 4 críticas · cobre o escopo aprovado em `user-stories-assessment-ui-ux.md`

> **Regra de decisão do híbrido**: a história vai para um grupo de jornada quando existe um fluxo
> concreto que o usuário percorre. Vai para o Grupo 5 quando o requisito atravessa todas as telas
> e não pertence a fluxo nenhum.

---

## Índice

| Grupo | Eixo | Histórias |
| ----- | ---- | --------- |
| 1. Lançar pagamento | Jornada | US-UI-01, US-UI-02 |
| 2. Consultar listas | Jornada | US-UI-03, US-UI-04 |
| 3. Fechar o mês | Jornada | US-UI-05, US-UI-06 |
| 4. Caminho que não existe | Jornada | US-UI-07 |
| 5. Teclado e contraste | Persona P-04 | US-UI-08, US-UI-09, US-UI-10, US-UI-11 |

---

# Grupo 1 — Lançar pagamento

## US-UI-01 — Saber que o pagamento foi registrado

**Persona**: P-01 Dono (afeta P-03) · **Criticidade**: 🔴 Crítica
**Atende**: RF-UI-21, RF-UI-22 · **Preserva**: RNF-UI-23 · **Afeta**: US-14
**Plano**: item 3.6 · **Fase**: 3

> Como **dono**, quero **ver a confirmação de que o pagamento foi gravado**, para
> **não ficar em dúvida se preciso lançar de novo**.

### Critérios de aceite

```gherkin
Cenário: Confirmação do pagamento nomeia aluno e valor
  Dado que lancei um pagamento de R$ 180,00 para a Maria
  Quando a gravação é concluída e sou levado para a tela inicial
  Então vejo uma confirmação que nomeia "Maria" e o valor "R$ 180,00"
  E a confirmação tem role="status"
  E ela desaparece sozinha, sem exigir que eu a feche

Cenário: A confirmação não bloqueia o próximo lançamento
  Dado que acabei de lançar um pagamento
  Quando quero lançar outro imediatamente
  Então a confirmação não cobre nem desloca o botão de lançar
  E o fluxo continua em no máximo três toques

Cenário: As outras cinco operações também confirmam
  Dado que concluí um cadastro, uma edição, uma inativação, uma despesa ou uma alteração de usuário
  Quando a operação é gravada
  Então vejo uma confirmação com role="status"

Cenário: Erro continua sendo erro
  Dado que uma operação falhou
  Quando o sistema informa
  Então usa role="alert", não role="status"
  E a mensagem tem a superfície de erro, nunca a de sucesso
```

### Verificação em tela

1. Lançar um pagamento real em `/payments/new` até o fim
2. Confirmar que a home mostra o nome e o valor, e que some sozinha
3. Repetir o lançamento imediatamente — confirmar que nada saltou de lugar
4. Cadastrar um aluno e confirmar que também há confirmação

---

## US-UI-02 — Voltar e trocar o aluno sem sair do fluxo

**Persona**: P-01 Dono · **Criticidade**: 🟡 Normal
**Atende**: RF-UI-23 · **Preserva**: RNF-UI-23, RNF-UI-24 · **Afeta**: US-14
**Plano**: item 3.7 · **Fase**: 3

> Como **dono**, quero **corrigir o aluno escolhido por engano com um toque confiável**, para
> **não precisar recomeçar o lançamento**.

### Critérios de aceite

```gherkin
Cenário: O retorno é um controle de verdade
  Dado que estou no passo 2 do lançamento, com um aluno já escolhido
  Quando procuro voltar para trocar o aluno
  Então o controle tem alvo de no mínimo 44×44px
  E não é um texto sublinhado de 14px

Cenário: Voltar preserva o que já foi digitado onde faz sentido
  Dado que troquei o aluno
  Quando volto ao passo 2
  Então o valor sugerido é recalculado para a matrícula do novo aluno

Cenário: A meta de três toques permanece
  Dado o caminho feliz, sem troca de aluno
  Quando lanço um pagamento
  Então nenhum passo novo foi inserido no fluxo
```

### Verificação em tela

1. Abrir `/payments/new`, escolher um aluno, avançar
2. Medir o alvo do "Trocar aluno" — confirmar ≥ 44px
3. Trocar o aluno e confirmar que o valor sugerido acompanhou
4. Refazer o caminho feliz contando os toques

---

# Grupo 2 — Consultar listas

## US-UI-03 — Ver mais alunos de uma vez no computador

**Persona**: P-01 no papel administrativo · **Criticidade**: 🟡 Normal
**Atende**: RF-UI-25, RF-UI-26, RF-UI-27 · **Preserva**: RNF-UI-24 · **Afeta**: US-04, US-07
**Plano**: itens 3.3, 3.4 · **Fase**: 3

> Como **quem opera o sistema no escritório o dia inteiro**, quero **ver a lista de alunos em linhas
> densas na tela grande**, para **parar de rolar quatro mil pixels para achar um nome**.

### Critérios de aceite

```gherkin
Cenário: Linha densa a partir de md
  Dado que abro /students numa janela de 1440px
  Quando a lista é exibida
  Então cada aluno ocupa uma linha de aproximadamente 48px
  E as colunas ficam alinhadas entre si
  E 40 alunos ocupam cerca de 1.900px, não cerca de 4.000px

Cenário: O celular não muda
  Dado que abro /students numa janela abaixo de md
  Quando a lista é exibida
  Então vejo o cartão empilhado exatamente como antes
  E todos os alvos de toque continuam com no mínimo 44px

Cenário: Ações alcançáveis por teclado
  Dado que estou no modo de linha densa
  Quando percorro a lista por teclado
  Então as ações da linha aparecem ao receber foco
  E não dependem do ponteiro do mouse

Cenário: A largura acompanha o tipo de tela
  Dado que abro uma rota de consulta em 1440px
  Então o conteúdo usa a largura de mesa
  E não fica limitado à coluna estreita de tarefa
```

### Verificação em tela

1. Abrir `/students` em 1440px e em 375px — comparar
2. Contar a rolagem total com a base de demonstração
3. Percorrer a lista só com Tab e confirmar que as ações aparecem
4. Repetir em `/users`, `/expenses`, `/classes`

---

## US-UI-04 — Saber que a tela está carregando

**Persona**: P-01 Dono, P-02 Professor · **Criticidade**: 🔴 Crítica
**Atende**: RF-UI-19, RNF-UI-09 · **Afeta**: todas as rotas dinâmicas
**Plano**: item 3.1 · **Fase**: 3

> Como **quem toca em "Alunos" e espera**, quero **ver que o sistema está trabalhando**, para
> **não achar que travou e tocar de novo**.

### Critérios de aceite

```gherkin
Cenário: Toda rota dinâmica sinaliza carregamento
  Dado que navego para qualquer uma das 12 rotas dinâmicas
  Quando a consulta ao banco ainda não retornou
  Então vejo um esqueleto com a forma do conteúdo esperado
  E não vejo uma tela congelada

Cenário: O esqueleto tem a forma do que vem
  Dado que abro /students
  Quando o esqueleto aparece
  Então ele tem linhas na forma de itens de lista
  E não é um spinner genérico

Cenário: Botão em espera continua legível
  Dado que submeti um formulário e o botão está desabilitado durante isPending
  Quando olho para o botão
  Então o texto tem contraste de no mínimo 4,5:1
  E não está a 50% de opacidade
```

> **Nota de escopo**: RNF-UI-09 (botão desabilitado legível) não constava do escopo aprovado no
> assessment, que listava RNF-UI-01 a 08. Foi incorporado aqui deliberadamente por pertencer à
> mesma jornada — a de esperar — e por afetar 20+ formulários. Registrado para que a inclusão
> seja visível, e não silenciosa.

### Verificação em tela

1. Estrangular a rede no DevTools e navegar para `/students` e `/reports`
2. Confirmar que o esqueleto tem a forma do conteúdo
3. Submeter um formulário e ler o rótulo do botão durante a espera

---

# Grupo 3 — Fechar o mês

## US-UI-05 — Enxergar o resultado do mês de relance

**Persona**: P-01 Dono · **Criticidade**: 🟡 Normal
**Atende**: RF-UI-04, RF-UI-17 · **Afeta**: US-17, US-18
**Plano**: itens 1.8, 3.5 · **Fases**: 1 e 3

> Como **dono**, quero **que o resultado do mês salte aos olhos**, para
> **saber se fechei positivo sem ter que procurar o número**.

### Critérios de aceite

```gherkin
Cenário: O resultado tem peso próprio
  Dado que abro /reports
  Quando o resultado do mês é exibido
  Então ele está em aproximadamente 36px, peso 700
  E não no mesmo tamanho do rótulo ao lado dele

Cenário: Valor de linha se distingue do corpo
  Dado que vejo uma lista com valores
  Quando um valor monetário é exibido
  Então está em aproximadamente 22px
  E se distingue do texto secundário por tamanho, não só por peso

Cenário: O total se separa de verdade
  Dado que uma seção termina com um total
  Quando olho para a separação
  Então há respiro de pelo menos 16px acima da linha
  E a borda tem contraste suficiente para ser vista
```

### Verificação em tela

1. Abrir `/reports` e olhar por dois segundos — o resultado deve ser a primeira coisa lida
2. Repetir em `/expenses`
3. Conferir a separação do total em ambas

---

## US-UI-06 — Comparar valores empilhados sem erro de leitura

**Persona**: P-01 Dono e no papel administrativo · **Criticidade**: 🔴 Crítica
**Atende**: RF-UI-05, RF-UI-17 · **Afeta**: US-15, US-17
**Plano**: item 1.8 · **Fase**: 1

> Como **quem confere números o dia inteiro**, quero **que os dígitos fiquem alinhados em coluna**, para
> **não ler um valor pelo outro**.

### Critérios de aceite

```gherkin
Cenário: Todo valor monetário usa dígitos de largura fixa
  Dado que qualquer tela exibe um valor em reais
  Quando o valor é renderizado
  Então usa tabular-nums
  E isso é garantido pelo componente, não por convenção de quem escreve a tela

Cenário: As seis ausências conhecidas são fechadas
  Dado que abro a tela de despesas, a tabela de preços da turma e o histórico do aluno
  Quando há valores empilhados verticalmente
  Então os dígitos alinham em coluna

Cenário: Nenhuma regressão de formatação
  Dado que os valores já eram formatados por formatBRL
  Quando passam pelo componente novo
  Então o texto exibido é idêntico ao anterior
```

### Verificação em tela

1. Abrir `/expenses` — receita, gasto e resultado empilhados devem alinhar
2. Abrir uma turma e olhar a tabela de preços
3. Abrir o perfil de um aluno com histórico de pagamentos

---

# Grupo 4 — Caminho que não existe

## US-UI-07 — Entender que o registro não existe, em português

**Persona**: P-01 Dono, P-02 Professor · **Criticidade**: 🟡 Normal
**Atende**: RF-UI-20 · **Preserva**: RNF-UI-21
**Plano**: item 3.2 · **Fase**: 3

> Como **quem abriu um link antigo de um aluno já removido**, quero **entender o que aconteceu na
> minha língua**, para **saber que não é um defeito do sistema e voltar ao que estava fazendo**.

### Critérios de aceite

```gherkin
Cenário: Registro inexistente tem tela própria
  Dado que acesso a URL de uma turma, aluno ou aula que não existe
  Quando o sistema responde
  Então vejo uma tela em português
  E não a tela padrão do Next em inglês

Cenário: A tela tem caminho de volta
  Dado que estou na tela de registro não encontrado
  Quando procuro sair dali
  Então há um caminho de volta visível
  E o cabeçalho de navegação continua disponível

Cenário: A linguagem é a do negócio
  Dado que a tela é exibida
  Quando leio a mensagem
  Então ela fala de turma, aluno ou aula
  E não de "página" ou "recurso não encontrado"

Cenário: Os cinco caminhos ativos estão cobertos
  Dado que notFound() é chamado de cinco pontos do sistema
  Quando qualquer um deles dispara
  Então todos chegam à tela em português
```

### Verificação em tela

1. Acessar `/students/<id-inexistente>` e `/classes/<id-inexistente>`
2. Acessar a aula de um dia em que a turma não funciona
3. Confirmar português, tom de negócio e caminho de volta

---

# Grupo 5 — Teclado e contraste (P-04)

Requisitos que atravessam todas as telas e não pertencem a fluxo nenhum.

## US-UI-08 — Enxergar onde estou ao navegar por teclado

**Persona**: P-04 · **Criticidade**: 🔴 Crítica
**Atende**: RNF-UI-03 (SC 2.4.7, nível A), RNF-UI-04 (SC 2.4.11)
**Plano**: itens 1.2, 1.4 · **Fase**: 1

> Como **quem navega sem mouse**, quero **ver claramente qual elemento está focado**, para
> **saber onde estou antes de apertar Enter**.

### Critérios de aceite

```gherkin
Cenário: O foco aparece no elemento visível
  Dado que percorro o seletor de dias da semana por teclado
  Quando um dia recebe foco
  Então o contorno aparece no rótulo visível de 44px
  E não no input de 1px que está escondido

Cenário: O foco não fica atrás do cabeçalho
  Dado que percorro uma lista longa em /students por teclado
  Quando o elemento focado entra na tela pelo topo
  Então ele fica inteiramente visível abaixo do cabeçalho fixo
  E não é encoberto pelos ~92px de altura dele

Cenário: O contorno de foco continua como está onde já funciona
  Dado que o foco global tem contorno de 3px com deslocamento
  Quando qualquer outro elemento recebe foco
  Então esse tratamento permanece inalterado
```

### Verificação em tela

1. Abrir uma turma, chegar ao seletor de dias só com Tab
2. Abrir `/students` e tabular até o meio da lista, observando o topo
3. Repetir em `/reports`

---

## US-UI-09 — Chegar ao conteúdo sem percorrer a navegação inteira

**Persona**: P-04 · **Criticidade**: 🔴 Crítica
**Atende**: RNF-UI-05 (SC 2.4.1, nível A), RNF-UI-06
**Plano**: itens 1.4, 1.5 · **Fase**: 1

> Como **quem navega por teclado**, quero **pular direto para o conteúdo e não esbarrar em "Sair"
> logo de cara**, para **não repetir a mesma travessia em toda página**.

### Critérios de aceite

```gherkin
Cenário: Existe atalho para o conteúdo
  Dado que carrego qualquer página interna
  Quando aperto Tab pela primeira vez
  Então o primeiro elemento focável é um atalho para o conteúdo principal
  E ele fica visível ao receber foco

Cenário: A navegação vem antes de sair
  Dado que percorro o cabeçalho por teclado
  Quando avanço pelos controles
  Então encontro os links de navegação antes do botão de sair

Cenário: O atalho leva mesmo ao conteúdo
  Dado que aciono o atalho
  Quando o foco se move
  Então ele vai para o elemento main
  E o próximo Tab continua de dentro do conteúdo
```

### Verificação em tela

1. Carregar `/` e apertar Tab uma vez — o atalho deve aparecer
2. Acioná-lo e confirmar que o foco entrou no conteúdo
3. Tabular pelo cabeçalho anotando a ordem dos controles

---

## US-UI-10 — Distinguir os campos e ler o que está escrito neles

**Persona**: P-04 · **Criticidade**: 🔴 Crítica
**Atende**: RNF-UI-01 (SC 1.4.11), RNF-UI-02 (SC 1.4.3), RNF-UI-07
**Plano**: itens 1.1, 1.3 · **Fase**: 1

> Como **quem usa o sistema sob sol forte ou com pouca visão**, quero **ver onde o campo começa e
> ler a instrução dentro dele**, para **preencher sem adivinhar**.

### Critérios de aceite

```gherkin
Cenário: A borda do campo é visível
  Dado que qualquer formulário é exibido
  Quando olho para um campo de texto ou select
  Então a borda tem contraste de no mínimo 3:1 contra a superfície
  E não os 1,93:1 atuais

Cenário: O placeholder é legível
  Dado que um campo exibe instrução como placeholder
  Quando leio "Comece a digitar" ou "0,00"
  Então o texto tem contraste de no mínimo 4,5:1
  E não os 3,08:1 atuais

Cenário: O checkbox tem a forma que declara
  Dado que uma tela exibe um checkbox de 20×20px
  Quando ele é renderizado
  Então mede 20×20px
  E não 20 de largura por 44 de altura

Cenário: Os alvos de toque do mobile não regridem
  Dado que a regra global de altura mínima foi restringida
  Quando abro qualquer formulário no celular
  Então inputs, selects e botões continuam com no mínimo 44px de altura
```

### Verificação em tela

1. Abrir `/login` e um formulário interno; medir o contraste da borda
2. Ler o placeholder da busca em `/students`
3. Inspecionar o checkbox de inativos em `/students` e `/users`
4. Conferir a altura dos campos em 375px

---

## US-UI-11 — Saber qual campo recusou o dado

**Persona**: P-04 · **Criticidade**: 🟡 Normal
**Atende**: RNF-UI-08 (SC 3.3.1, nível A)
**Plano**: item 2.2 · **Fase**: 2

> Como **quem usa leitor de tela**, quero **que o erro esteja ligado ao campo que o causou**, para
> **saber o que corrigir sem varrer o formulário inteiro**.

### Critérios de aceite

```gherkin
Cenário: Todo campo associa seu erro
  Dado que a validação recusou um select, uma busca ou um textarea
  Quando o erro é exibido
  Então o campo tem aria-invalid
  E o erro está referenciado por aria-describedby

Cenário: Os oito campos hoje descobertos passam a ter tratamento
  Dado que existem 5 selects manuais, 2 buscas e 1 textarea sem tratamento
  Quando qualquer um deles recusa um dado
  Então tem o mesmo tratamento que o Field já oferece

Cenário: O erro não fica solto no fim do formulário
  Dado que a validação do servidor recusou um campo específico
  Quando o erro aparece
  Então está junto do campo
  E não como parágrafo isolado no rodapé
```

### Verificação em tela

1. Submeter uma despesa sem categoria e observar onde o erro aparece
2. Repetir com o formulário de matrícula
3. Percorrer com leitor de tela confirmando que o erro é anunciado junto do campo

---

# Rastreabilidade do escopo excluído

Os requisitos abaixo **não têm história** por decisão registrada no assessment (Questão 6 = A):
não possuem narrativa de usuário articulável. São refatoração interna, e permanecem rastreados
por ID de requisito e por item do plano.

| Requisitos | Natureza | Plano | Fase |
| ---------- | -------- | ----- | ---- |
| RF-UI-01, 02, 03, 06 | Tokens de design, escala tipográfica, fonte | 1.6, 1.7 | 1 |
| RF-UI-07, 08, 09 | Superfície recuada, elevação, superfícies de estado | 1.6 | 1 |
| RF-UI-10 a 16, 18 | Os 9 componentes do kit | 2.1 a 2.7 | 2 |
| RF-UI-24 | Convenção única de hover | 2.6 | 2 |
| RF-UI-28, 29 | Ritmo vertical, `pb-24` condicional | 3.4, 4.4 | 3 e 4 |
| RF-UI-30, 31 | Conjunto fechado de 8 ícones | 4.3 | 4 |
| RF-UI-32, 33 | Movimento nos três pontos, `prefers-reduced-motion` | 4.1 | 4 |
| RNF-UI-10 a 24 | Preservação, verificação, segurança | transversais | todas |

**Por que não viraram história**: "Como desenvolvedor, quero um sistema de design consistente" é
antipadrão — o critério de aceite degenera em "o código foi escrito". Estes requisitos são
verificados pelos 13 critérios anti-IA e pelos RNF de verificação, não por narrativa.

---

# Conformidade INVEST

| Critério | Como foi atendido |
| -------- | ----------------- |
| **Independent** | Cada história entrega valor sozinha. Existem dependências de **ordem de execução** (US-UI-06 precisa do componente da Fase 1; US-UI-03 precisa do Card da Fase 2), declaradas no cabeçalho de cada história como fase — mas nenhuma depende de outra para *ter valor* |
| **Negotiable** | Nenhuma história prescreve implementação. Nomes de componente aparecem só na rastreabilidade, nunca no critério de aceite |
| **Valuable** | Cada história articula valor para uma persona nomeada. As que não conseguiam articular estão na tabela de escopo excluído |
| **Estimable** | Cada história aponta os itens do plano que a implementam, todos já estimados em P/M/G na auditoria |
| **Small** | Nenhuma história atravessa mais de uma fase, com uma exceção declarada: **US-UI-05** atravessa as fases 1 e 3, porque o componente e sua aplicação nas telas foram separados no plano. Registrado em vez de disfarçado |
| **Testable** | Todo `Then` é verificável por navegador, por medição de contraste ou por grep. Onde havia número, o número está no critério |

---

# Verificação de não-contradição

- **Contra US-01 a US-20**: nenhuma história altera regra de negócio, permissão ou cálculo. US-UI-01
  e US-UI-02 tocam o fluxo de US-14 acrescentando confirmação e corrigindo o retorno, sem alterar
  o que US-14 especifica. US-UI-03 muda a apresentação das listas de US-04 e US-07, não seu conteúdo
- **Contra RNF-UI-19 a 24 (preservação)**: US-UI-02 e US-UI-01 declaram explicitamente a meta de três
  toques como critério; US-UI-03 e US-UI-10 declaram os 44px do mobile como critério de não-regressão
- **Contra o acesso do professor (INV/US-03)**: nenhuma história amplia o que P-02 enxerga. US-UI-04
  e US-UI-07 servem o professor apenas em estados de carregamento e de registro inexistente
