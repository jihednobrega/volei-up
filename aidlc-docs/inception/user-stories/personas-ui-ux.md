# Personas — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — User Stories, Parte 2
**Ciclo**: Redesign de UI/UX (2º ciclo)
**Gerado em**: 2026-08-03T21:45:00Z
**Base**: `requirements-ui-ux-redesign.md`, `ui-ux-audit/audit-report.md`, `personas.md` (ciclo original)

> Este documento **acrescenta** uma persona. As personas P-01 (Dono), P-02 (Professor) e
> P-03 (Responsável/Aluno) permanecem exatamente como definidas em `personas.md` e são
> referenciadas aqui sem qualquer alteração.

---

## P-04 — Quem depende do teclado e do contraste

**Papel no sistema**: qualquer um dos papéis existentes — `DONO` ou `PROFESSOR`
**Tipo**: dimensão de acesso, não um quarto papel

### Por que esta persona existe

O ciclo tem **8 requisitos bloqueantes de acessibilidade**, dois deles WCAG nível A. Sem uma
persona, esses requisitos não têm dono: viram uma lista de conformidade que alguém marca no fim,
em vez de necessidades de alguém que usa o sistema.

Ela não substitui P-01 nem P-02. É a **mesma pessoa**, em condições que as outras personas não
descrevem.

### O que sabemos — e o que não sabemos

Esta é a parte que precisa ficar explícita, porque persona inventada é pior que persona ausente.

**Não sabemos** se a Escola de Vôlei UP tem hoje algum usuário com deficiência permanente. Isso
nunca foi levantado com o cliente. Nenhuma afirmação abaixo depende dessa informação.

**Sabemos**, porque está documentado no código e nos requisitos do ciclo original:

- O sistema é operado **na beira da quadra, sob sol forte** — `globals.css:79` justifica a escolha
  do tom de aviso dizendo que "o âmbar claro habitual reprova em contraste e some sob o sol da quadra"
- É operado **com uma mão ocupada**, segurando prancheta, bola ou o próprio celular
- É operado **entre uma turma e outra**, sem tempo e sem mesa — P-01 descreve isso
- O zoom **não** é bloqueado, e `layout.tsx:23` documenta que isso foi decisão deliberada
- Alvos de toque de 44px foram exigidos como requisito não-funcional (NFR-47) desde o ciclo original

Ou seja: a preocupação com condição adversa **já existia no projeto**. Esta persona só lhe dá nome.

### Três formas de precisar da mesma coisa

| Forma | Exemplo neste produto | O que exige |
| ----- | --------------------- | ----------- |
| **Permanente** | Alguém com baixa visão, ou que não usa mouse | Contraste real, foco visível, ordem de tabulação lógica, rótulo associado ao campo |
| **Temporária** | Braço imobilizado; catarata em recuperação | As mesmas coisas |
| **Situacional** | Sol batendo na tela; uma mão segurando a bola; celular no bolso do agasalho | As mesmas coisas |

A terceira coluna é idêntica nas três linhas. É esse o argumento: **não é preciso saber quem é o
usuário permanente para justificar o trabalho** — a situação adversa é o cotidiano documentado
deste produto.

### Objetivos

- Saber **onde está** ao navegar sem mouse, em qualquer tela
- Distinguir os limites de um campo de formulário sem forçar a vista
- Ler o que está escrito dentro do campo, inclusive a instrução que hoje é placeholder cinza-claro
- Saber **qual** campo recusou o dado, não apenas que algo deu errado
- Chegar ao conteúdo sem percorrer os até 8 controles do cabeçalho em toda página

### Frustrações no estado atual

Todas verificadas na auditoria, com evidência:

- **O foco some.** No `WeekdayPicker`, o contorno é aplicado no `<input>` de 1px escondido, não no
  rótulo visível de 44px (`WeekdayPicker.tsx:106`). Navegando por teclado, não há como saber onde se está
- **O foco fica atrás do cabeçalho.** O header é `sticky` com ~92px e não há `scroll-margin-top`
  em lugar nenhum. Ao tabular por uma lista longa, o elemento focado entra por baixo dele
- **Os campos quase não têm borda.** 1,93:1 contra o branco — abaixo do mínimo de 3:1, e é o único
  indicador de que ali existe um campo
- **A instrução dentro do campo é ilegível.** Placeholder a 3,08:1. E não é decoração: em
  `StudentManagement.tsx:130` o texto é "Comece a digitar"
- **"Sair" vem antes de tudo.** No DOM, o seletor de filial e o botão de sair vêm **antes** da
  navegação (`AppHeader.tsx:38-43`). A primeira parada de tab, em toda página, é o botão mais destrutivo
- **Metade dos campos não diz qual errou.** Os 5 selects manuais, os 2 campos de busca e o textarea
  não têm `aria-invalid` nem `aria-describedby` — o erro aparece como parágrafo solto no fim do formulário
- **O checkbox está deformado.** Declara 20×20px e renderiza 20×44px, porque a regra global de
  altura mínima atinge `input[type=checkbox]` (`globals.css:120-124`)

### Perfil técnico

Não presumido. O que se sabe: navega por teclado por necessidade ou por velocidade; pode usar
leitor de tela; pode usar zoom do navegador — que este produto deliberadamente não bloqueia.

### Critério de sucesso

Consegue completar as jornadas de P-01 e P-02 — lançar um pagamento, abrir a lista da aula,
consultar um aluno — **sem mouse e sem precisar de ajuda**, sabendo a cada momento onde está o
foco e o que o sistema espera dela.

### Implicações de design

1. Foco visível **no elemento que a pessoa vê**, nunca em input escondido
2. Elemento focado nunca encoberto por cabeçalho fixo
3. Ordem de tabulação seguindo a ordem lógica: navegar antes de sair
4. Borda de campo com contraste ≥ 3:1 — é o único indicador de que existe um controle ali
5. Nenhum texto funcional abaixo de 4,5:1, placeholder incluído
6. Erro sempre associado programaticamente ao campo que o causou
7. Ação revelada em hover precisa estar igualmente disponível em `focus-within`
8. Ícone ou cor jamais como único indicador de informação

---

## Mapa de personas × histórias deste ciclo

| Persona | Histórias |
| ------- | --------- |
| **P-01 — Dono** | US-UI-01, US-UI-02, US-UI-04, US-UI-05, US-UI-06, US-UI-07 |
| **P-02 — Professor** | US-UI-04, US-UI-07 |
| **P-01 no papel administrativo** | US-UI-03, US-UI-06 |
| **P-03 — Responsável/Aluno** | nenhuma diretamente — não é usuário do sistema |
| **P-04 — Teclado e contraste** | US-UI-08, US-UI-09, US-UI-10, US-UI-11 |

**Nota sobre P-03**: permanece sem história neste ciclo, pelo mesmo motivo do ciclo original —
não acessa o sistema. É afetada indiretamente por US-UI-01, já que a confirmação de pagamento
protege o registro que sustenta a cobrança que ela recebe.

**Nota sobre "papel administrativo"**: o ciclo original não criou persona separada para quem opera
o sistema no escritório o dia inteiro; P-01 acumula esse uso. As histórias US-UI-03 e US-UI-06
tratam justamente do custo desse uso prolongado, e ficam atribuídas a P-01 nesse modo de operação.
Criar uma persona nova para isso seria decisão do cliente, não minha — fica registrado como
observação, não como alteração.
