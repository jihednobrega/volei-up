# Decisões de Arquitetura

Cada decisão com o **motivo** e o que ela impede. Escrito para quem chega ao projeto sem ter
participado das conversas.

Quando uma decisão parecer estranha, procure aqui antes de "corrigi-la".

---

## D-01 — Dinheiro é inteiro em centavos, sempre

**Decisão**: nenhum valor monetário usa ponto flutuante, em nenhuma camada.

**Motivo**: em ponto flutuante, `0.1 + 0.2` resulta em `0.30000000000000004`. Num relatório
financeiro, isso vira centavos fantasmas — e um relatório errado destrói a confiança no
sistema inteiro, que é justamente o produto sendo entregue.

**Como é protegido**: não existe função que converta centavos em decimal. `parseFloat` e
`toFixed` são erro de lint.

**O que isso impede**: alguém "simplificar" usando números decimais e só descobrir o problema
quando o cliente questionar um total.

---

## D-02 — Nenhuma função de domínio lê o relógio

**Decisão**: toda função que depende do tempo recebe a data de referência como parâmetro.

**Motivo**: sem isso, "quem vence hoje" e "qual a lista de hoje" seriam impossíveis de testar
de forma determinística.

**Efeito colateral desejado**: o fuso da escola passa a ser resolvido num único lugar. O
professor às 22h de terça vê a lista de terça, não a de quarta.

---

## D-03 — O professor alcança um conjunto fechado de consultas

**Decisão**: `src/lib/db/teacher/` contém as únicas consultas acessíveis ao papel `TEACHER`,
todas com projeção fixa e mínima.

**Motivo**: a alternativa — buscar tudo e remover campos depois — falha no dia em que alguém
escreve uma consulta nova e esquece o filtro.

**Como é protegido**: o dado protegido **nunca sai do banco**. Um campo novo acrescentado a
`Student` não aparece para o professor sem alteração deliberada daquele arquivo.

**Origem**: exigência literal do cliente, registrada no cabeçalho do módulo.

---

## D-04 — `BranchScope` não tem construtor público

**Decisão**: o tipo só é produzido pelas guardas em `src/lib/auth.ts`.

**Motivo**: uma consulta operacional sem escopo de filial **não compila** — a assinatura o
exige e apenas a guarda o fornece.

**O que isso impede**: uma consulta escrita distraidamente numa unidade futura esquecer o
filtro de filial e vazar dado entre unidades.

---

## D-05 — O módulo de repetição é incapaz de envolver escrita

**Decisão**: `src/lib/infra/retry.ts` exporta apenas `retryRead`. Não existe `retry` genérico
nem `retryWrite`.

**Motivo**: um lançamento de pagamento repetido automaticamente produz **duplicidade
financeira**.

**Como é protegido**: um teste verifica a lista de exportações do módulo. Se alguém
acrescentar uma versão genérica "para completar", o teste falha.

**A limitação é a proteção**, não uma lacuna a preencher.

---

## D-06 — Auditoria e registro filtram por lista de permissão

**Decisão**: campos permitidos são declarados explicitamente; o resto é descartado.

**Motivo**: com lista de exclusão, um campo novo entraria por padrão e alguém precisaria
lembrar de removê-lo. Com lista de permissão, ele **nasce fora**.

**Detalhe**: o campo é **descartado**, não redigido. Gravar `cpf: "[REDIGIDO]"` já revelaria
que aquela pessoa tem CPF naquele contexto.

---

## D-07 — Falha de autenticação é indistinguível, inclusive no tempo

**Decisão**: e-mail inexistente, senha incorreta e usuário inativo produzem a mesma mensagem
**e o mesmo tempo de processamento**.

**Motivo**: a mensagem idêntica não bastaria. Sem a verificação artificial de hash, "não achei"
responde em microssegundos e "achei mas a senha está errada" leva dezenas de milissegundos —
diferença suficiente para descobrir quais e-mails estão cadastrados.

**Como é protegido**: um cenário end-to-end compara as duas mensagens. Se alguém diferenciá-las
para ser mais útil, o teste falha.

---

## D-08 — Com uma unidade, o recurso de unidades desaparece

**Decisão**: o seletor de filial **não é renderizado** com uma única filial. Não escondido, não
desabilitado.

**Motivo**: a escola tem uma unidade hoje. Um recurso criado para uma segunda hipotética não
pode acrescentar etapa à operação diária — isso comprometeria a meta de três toques e, com ela,
a adoção pelo dono.

**Distinção importante**: gerenciar unidades e alternar entre elas são coisas diferentes. A
tela `/branches` existe sempre; o seletor no cabeçalho só aparece com duas.

---

## D-09 — Cache nunca em dado financeiro

**Decisão**: turmas e unidades podem ser servidas de cache. Alunos, matrículas, pagamentos,
despesas e relatórios, nunca.

**Motivo**: o dono lança um pagamento e precisa vê-lo refletido imediatamente. Ver saldo
desatualizado reproduz exatamente a sensação da planilha não confiável — o problema que o
sistema veio eliminar.

**É regra de produto, não técnica.**

---

## D-10 — O middleware é a camada mais fraca, de propósito

**Decisão**: a autorização é verificada dentro de cada ação, mesmo existindo middleware.

**Motivo**: o middleware protege a **navegação**, não a operação. Ele não enxerga o banco,
trabalha com o conteúdo do token e é contornável por qualquer chamada que não passe por
navegação.

**O que isso impede**: alguém concluir que o middleware basta e relaxar as guardas.

---

## D-11 — Aplicação única, unidades como fases de construção

**Decisão**: um projeto Next.js, sem pacotes separados. As quatro unidades de trabalho são
fases, não artefatos.

**Motivo**: duas pessoas usam o sistema, a escala é de centenas de alunos e há um único
desenvolvedor. Monorepo ou serviços independentes introduziriam custo de coordenação e
implantação sem benefício correspondente.

---

## D-12 — Neon em vez de Supabase

**Decisão revertida.** A recomendação inicial era Supabase.

**Motivo da reversão**: Auth.js foi confirmado como camada de autenticação, e o MVP não tem
armazenamento de arquivos. Os dois diferenciais do Supabase ficariam ociosos — pagar-se-ia por
capacidade não utilizada.

Registrado como reversão explícita, e não alterado em silêncio: decisão revertida sem registro
é como a documentação perde a confiança de quem lê.

---

## D-13 — MFA suportado, porém opcional

**Decisão**: o segundo fator existe e vem desativado por padrão.

**Motivo**: a regra de segurança exige que MFA seja **suportado** para contas administrativas,
não que seja imposto. O dono tem perfil técnico baixo e opera em rajadas de segundos na quadra
— MFA obrigatório poderia simplesmente fazê-lo voltar para a planilha.

Um sistema seguro que ninguém usa não protege nada.

---

## D-14 — Sem compromisso formal de disponibilidade

**Decisão**: há compromisso prático de funcionamento em horário de aula, sem percentual
contratado.

**Motivo**: a disponibilidade depende da Vercel e do provedor de banco, não do desenvolvedor.
Assumir o compromisso seria vender a garantia de um terceiro.

---

## D-15 — Sem recuperação automática de senha para o dono

**Decisão**: o dono redefine a senha de professores; a dele exige intervenção técnica.

**Motivo**: recuperação por e-mail acrescentaria serviço de e-mail transacional ao escopo.

**Risco aceito, com condição**: precisa ser combinado explicitamente com o cliente. Sem isso,
vira chamado de emergência num sábado.

---

## D-16 — O dia que a turma não oferece não existe na tela

**Decisão**: o seletor de dias da matrícula **não renderiza** os dias fora da turma. Não os
desabilita, não os esmaece.

**Motivo**: um controle desabilitado continua no HTML, continua sendo anunciado por leitor de
tela e comunica *"existe, mas você não pode"* — o que convida o dono a procurar como habilitar.

O erro que isso elimina é grave e silencioso: um aluno matriculado num dia em que a turma não
funciona nunca apareceria em lista de chamada alguma, e ninguém entenderia o motivo.

A ação verifica a mesma regra de novo. Aqui a regra evita o engano; lá, o ataque.

---

## D-17 — Conflito de horário avisa, e a interface oferece o caminho de seguir

**Decisão**: a ação devolve conflito como **sucesso** com carga informativa, e o modal apresenta
uma confirmação — não uma mensagem de erro.

**Motivo**: o dono sabe coisas que o sistema não sabe: treino extra, reposição, quadra
diferente. Ser barrado por uma regra que não pode contornar é o tipo de coisa que faz alguém
abandonar o sistema e voltar para a planilha.

Devolver como falha faria a interface tratar aviso como erro, e o caminho natural do
desenvolvedor seguinte seria bloquear.

**Protegido por teste**: `EnrollmentModal.test.tsx` falha se o conflito voltar a ser erro.

---

## D-18 — O valor exibido é derivado, nunca lido direto

**Decisão**: toda exibição de mensalidade chama `amountInForce(matrícula, hoje)`.

**Motivo**: ler `monthlyAmount` direto acertaria quase sempre — e erraria **exatamente na virada
do mês**, que é quando o dono confere a cobrança. Um valor errado nessa hora custa mais do que
muitos valores errados em hora nenhuma.

---

## D-19 — A lista da aula do dia é deliberadamente pobre em recursos

**Decisão**: sem busca, sem filtro, sem ação, sem ordenação configurável.

**Motivo**: o professor abre a tela em pé, na quadra, com pressa, antes do treino. Cada elemento
a mais é algo para interpretar naquele momento. A tela responde a uma pergunta — *quem é da
minha aula de hoje* — e nada além.

O arquivo registra a decisão e instrui: *"se um dia parecer que falta algo aqui, releia este
parágrafo antes de acrescentar"*.

**Consequência aceita**: o professor de uma turma grande rola a lista. É mais barato do que
qualquer controle a mais naquele contexto.

---

## D-20 — Acesso a turma alheia devolve 404, não lista vazia

**Decisão**: o professor que alcançar a rota de outra turma recebe página inexistente.

**Motivo**: uma lista vazia pareceria "turma sem alunos hoje" e o confundiria — ele procuraria
o problema no cadastro. Aqui segurança e clareza apontam para o mesmo lado.

---

## D-21 — A busca de alunos filtra no aparelho

**Decisão**: a lista completa é carregada uma vez e filtrada em memória, sem consulta por tecla.

**Motivo**: a escola tem dezenas de alunos, não milhares, e o 4G da quadra é instável. Uma
consulta por tecla digitada seria mais lenta justamente onde o sistema é usado.

**Reversão preparada**: `searchStudentsAction` já existe e busca no banco. Se a escola crescer, a
troca é de uma linha.

---

## Riscos aceitos

| Risco | Decisão de quem | Consequência se ocorrer |
| ----- | --------------- | ----------------------- |
| Perda de até 24h de lançamentos | Desenvolvedor | O dono precisa relembrar os pagamentos do dia, sem ajuda do sistema |
| Multi-unidade não solicitada pelo cliente | Desenvolvedor | 6 a 10 dias de escopo sobre um orçamento já ampliado |
| Sem recuperação de senha do dono | Desenvolvedor | Intervenção técnica direta necessária |
| Sem compromisso de disponibilidade | Desenvolvedor | Indisponibilidade eventual sem consequência contratual |

Todos registrados nominalmente para que, se algum dia se materializarem, exista registro de que
foram escolhas conscientes — não descuidos.

## D-22 — Situação de pagamento é derivada, nunca gravada

**Decisão**: quitado, parcial e em aberto são calculados na leitura, comparando a soma dos
pagamentos do mês com o valor em vigor **naquele** mês.

**Motivo**: uma coluna `status` estaria correta no instante da gravação e erraria depois de todo
evento posterior — um estorno, um complemento, uma alteração de mensalidade com vigência no mês
seguinte. Ela mostraria "pago" num mês que voltou a ficar em aberto, e o dono descobriria pela
reclamação da família.

**Armadilha registrada**: o valor comparado é o do **mês de referência**, não o de hoje. Se a
mensalidade subiu em abril, março continua devendo o valor antigo. A propriedade P-06 existe só
para pegar isso — um teste de exemplo com dados fixos passaria sem notar.

---

## D-23 — Pagamento se estorna; despesa se exclui

**Decisão**: assimetria deliberada. Não existe exclusão de pagamento em módulo algum — nem no
repositório, nem nas ações. Despesa pode ser editada e excluída livremente.

**Motivo**: o critério é quem é afetado.

| | Pagamento | Despesa |
| --- | --- | --- |
| Terceiro afetado | A família, que pode questionar | Ninguém |
| Consequência do erro | Cobrança ou crédito indevido | Resultado do mês do próprio dono |

O rigor do pagamento protege a relação com quem paga. A despesa é a contabilidade do dono
consigo mesmo.

**Protegido por teste**: `finance-contract.test.ts` falha se `deletePayment` aparecer.

---

## D-24 — A data de corte não é editável pela aplicação

**Decisão**: `cutoff.ts` exporta uma única função, de leitura. A gravação acontece uma vez, na
implantação, pela semente.

**Motivo**: ela é a fronteira contratual entre o que o sistema garante e o que ficou nas
planilhas. Movê-la para trás faria o sistema afirmar que garante meses que nunca teve; para a
frente, descartaria meses que registrou. Nos dois casos, um relatório já conferido pelo cliente
mudaria de valor sem que nenhum dado tivesse sido alterado.

**Por que no banco e não em variável de ambiente**: uma variável alterada no painel da Vercel
moveria a fronteira sem deixar rastro no sistema nem em auditoria.

**Protegido por teste**: `expect(Object.keys(cutoffModule)).toEqual(['findCutoffDate'])`.

---

## D-25 — O aviso de pagamento repetido só dispara em mês quitado

**Decisão**: lançar num mês **parcial** não pede confirmação. O que falta aparece como
informação na tela.

**Motivo**: com pagamento parcial aceito, o complemento é rotina. Um aviso que aparece na
operação normal deixa de ser aviso — o dono aprende a confirmar sem ler, e confirma do mesmo
jeito no dia do lançamento realmente duplicado.

**Consequência**: o aviso fica reservado ao caso que merece atenção, e o caminho de três toques
da US-14 não ganha etapa.

---

## D-26 — Verificação contínua a partir da U3

**Decisão**: a partir da metade da U3, cada camada é compilada e testada antes de seguir para a
próxima, em vez de deixar tudo para o estágio Build and Test.

**Motivo**: as três primeiras unidades foram escritas e aprovadas sem uma única compilação. A
primeira execução encontrou, de uma vez:

| Achado | Gravidade |
| ------ | --------- |
| `parseCents("1.2.3,45")` devolvia R$ 123,45 em vez de recusar | Defeito de domínio |
| Valor da matrícula chegava como texto e virava `NaN` | Funcionalidade central quebrada |
| `prisma/seed.ts` referenciado e inexistente | Implantação falharia |
| `@testing-library/user-event` usado sem ser dependência | Testes não rodariam |
| `playwright.config.ts` incompatível com `exactOptionalPropertyTypes` | Nunca compilaria |

Nenhum é grave isoladamente. Juntos são a diferença entre "código gerado" e "código que
funciona", e cada unidade nova os enterrava mais fundo.

**Custo aceito**: sai da ordem sugerida pelo AI-DLC, que concentra a verificação num estágio
próprio ao fim da construção.

## D-27 — A cobrança nunca consulta a idade do aluno

**Decisão**: `recipientOf` escolhe o responsável sempre que houver telefone dele, qualquer que
seja a idade do aluno. A idade não aparece na função.

**Motivo**: a RN-60 mantém o responsável cadastrado depois dos 18 anos **porque a relação
financeira costuma continuar**. Quem paga é quem deve receber a cobrança.

Consultar a idade mandaria a mensagem para o aluno recém-adulto enquanto o pai continua pagando
— e o pai descobriria pelo filho.

**Por que isso é registrado como decisão**: parece contra-intuitivo, e alguém revisando vai achar
natural "corrigir". O modo de falha dessa correção **não é um teste vermelho — é uma cobrança no
telefone errado**.

**Protegido por**: propriedade P-13 e comentário no próprio código.

---

## D-28 — Visão de competência, com duas exceções declaradas

**Decisão**: a receita conta no mês que ela **cobre**, não no mês em que o dinheiro entrou.

Duas exceções:

| Caso | Atribuição | Motivo |
| ---- | ---------- | ------ |
| Taxa de matrícula | Mês do recebimento | Ela não cobre mês nenhum (RN-109) |
| Referência anterior ao corte | Mês do corte | O INV-07 proíbe afirmar sobre o período antigo |

**A frase que explica ao dono**: *"Mensalidade conta pelo mês que ela cobre. A taxa conta quando
entra, porque não cobre mês nenhum. O que veio de antes do sistema aparece junto, separado."*

**Consequência aceita**: a tela de despesas da U3, já entregue, foi alterada para a mesma
definição. Sem isso, o dono veria dois valores para "receita de março" em duas telas — o tipo de
discrepância que destrói a confiança no sistema inteiro.

**A U3 não estava errada.** Ela respondia outra pergunta.

---

## D-29 — O sistema não envia mensagem, e não registra envio

**Decisão**: o aviso abre o WhatsApp do dono com o texto pronto. Nada é gravado como "enviado".

**Motivo**: ele pode fechar o aplicativo sem enviar, e o sistema não tem como saber. **Um
registro que mente é pior que ausência de registro** — e um histórico de cobranças que afirma
envios que não aconteceram levaria o dono a não cobrar quem precisa.

O que fica registrado é o **acionamento**: quem pediu o link e quando.

**Reflexo na interface**: o botão diz "Abrir WhatsApp", não "Enviar".

---

## D-30 — O texto da cobrança é do dono

**Decisão**: o dono escreve a mensagem; o sistema preenche nome, valor, vencimento, turma e mês.
Um texto padrão vem pronto.

**Motivo**: o tom de uma cobrança é decisão de relacionamento, não técnica. Ele conhece as
famílias e sabe o que soa natural na escola dele. Uma frase que soe errada desgasta exatamente a
relação que o recurso deveria facilitar.

**Marcador escrito errado não é recusado** (RN-154): fica literal, e a pré-visualização o revela.
Recusar transformaria um campo livre num formulário com regras que ele precisaria aprender, para
evitar um erro que se corrige sozinho ao ser visto.

⚠️ **O texto padrão precisa passar pelo cliente antes da entrega.** É editável, mas a primeira
mensagem que sair do sistema sairá com ele.

---

## D-31 — Zero e vazio dizem coisas diferentes

**Decisão**: turma sem receita aparece com `R$ 0,00`; mês anterior sem dados aparece com
explicação, não com zeros.

**Motivo**: são afirmações distintas.

- **Zero** afirma que houve o período e ninguém pagou
- **Vazio** afirma que o período não existe no sistema

No primeiro mês de uso, três zeros na coluna de comparação fariam o dono comparar com um mês que
nunca existiu. E uma turma que some da lista faria ele achar que ela deixou de existir.

## D-32 — O middleware também filtra por papel, e continua não sendo segurança

**Decisão**: o middleware redireciona o professor que navegar para uma rota do dono, em vez de
deixar a página estourar.

**Motivo — operacional, não de segurança.**

Antes desta mudança, a guarda da página lançava e a resposta saía como **HTTP 500**. O professor
via "Acesso negado" corretamente e nada vazava, mas cada navegação negada virava um erro de
servidor no registro.

Num sistema em que erro de servidor deveria ser raro, **um 500 de verdade ficaria enterrado no
meio das negações rotineiras** — e monitoramento que ninguém consegue ler é monitoramento que
não existe.

**A D-10 continua valendo.** Se esta filtragem for removida, nada fica inseguro: a guarda dentro
de cada ação continua negando, e a projeção da consulta continua sendo a terceira camada. O que
se perde é o registro limpo.

**O caso irregular, registrado no código**: `/classes` é do dono, mas `/classes/<id>/<dia>` — a
lista de chamada — é do professor. A verificação conta segmentos em vez de comparar prefixo.

**Descoberto** na varredura manual de 03/08/2026, exercitando a aplicação com sessões reais.
Nenhum teste pegava: eles verificam que a guarda **nega**, não com qual código HTTP.

## D-33 — A política de conteúdo usa nonce por requisição, montada no middleware

**Decisão**: a CSP saiu do `next.config.ts` e passou a ser montada em `src/middleware.ts`, com
um nonce novo a cada resposta.

**Motivo**: com `script-src 'self'` estático, os scripts **inline** que o Next.js injeta para
iniciar a hidratação eram bloqueados pelo navegador.

O efeito era total e silencioso: **a aplicação inteira ficava sem interatividade.** A página
renderizava, o CSS carregava, e nenhum botão de nenhuma tela fazia nada. Sem erro visível, sem
requisição, sem registro no servidor.

**Por que não afrouxar para `unsafe-inline`**: seria abrir mão do controle inteiro para resolver
um detalhe de implementação do framework. O nonce resolve mantendo a proteção.

**Detalhes que não são opcionais**:

- O cabeçalho é definido nas **headers da requisição** e da resposta. O Next lê o da requisição
  para aplicar o mesmo nonce aos scripts que emite.
- `'strict-dynamic'` permite que o script inicial, autorizado pelo nonce, carregue os demais.
- `'unsafe-eval'` entra **apenas em desenvolvimento**, porque a recarga automática depende dele.

**Protegido por**: `tests/e2e/login.spec.ts`, que falha se qualquer bloqueio de CSP aparecer no
console. É o único tipo de teste que pega — tipos, jsdom e build não enxergam CSP.

---

## D-34 — Formulário com ação de cliente usa `ActionForm`, não `<form action={fn}>`

**Decisão**: existe `src/components/ui/ActionForm.tsx`, e todos os 26 formulários do sistema
passaram a usá-lo.

**Motivo**: quando o React recebe uma **função de cliente** em `action`, ele renderiza
`action="javascript:throw ..."` como marcador. A diretiva `form-action 'self'` bloqueia URLs
`javascript:`, e o navegador cancela o envio antes de o React interceptar.

O `ActionForm` usa `onSubmit` com `preventDefault`. O `<form>` renderizado **não tem atributo
`action` algum** — não há URL para a CSP avaliar.

**Distinção que importa**: ações de servidor (`'use server'`) passadas direto a `<form>` **não**
têm esse problema — o React renderiza um POST para a própria origem, que a CSP permite. O
problema é exclusivo de função de cliente.

**O que se perde**: sem hidratação, o formulário não funciona de forma alguma. Com
`<form action>` nativo haveria degradação graciosa. Aceito: o sistema já exige JavaScript em
todas as telas.
