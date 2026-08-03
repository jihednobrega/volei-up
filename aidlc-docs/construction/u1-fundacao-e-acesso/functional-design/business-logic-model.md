# Modelo de Lógica de Negócio — U1 Fundação e Acesso

**Estágio**: CONSTRUCTION — Functional Design (U1)
**Gerado em**: 2026-07-31T19:04:51Z

Desenho independente de tecnologia. Descreve **o que** acontece e **por quê**, não como
implementar.

---

## 1. Fluxo de autenticação

```text
ENTRADA: email, senha

1. Normalizar e-mail (minusculas, sem espacos)
2. Consultar tentativas recentes daquele e-mail
3. Calcular atraso progressivo (RN-12) e aguardar
4. Buscar usuario pelo e-mail
5. Verificar senha contra o hash armazenado
   |
   +-- usuario inexistente, senha incorreta, ou usuario inativo
   |     -> registrar tentativa malsucedida
   |     -> registrar evento FALHA_ENTRADA
   |     -> devolver mensagem GENERICA (RN-09, RN-10)
   |
   +-- credenciais validas
         |
         +-- MFA ativo?
         |     sim -> exigir segundo fator antes de criar sessao (RN-15)
         |
         +-- registrar tentativa bem-sucedida (zera contagem)
         +-- registrar evento ENTRADA
         +-- criar sessao
         |
         +-- precisaTrocarSenha?
               sim -> levar a troca de senha, bloqueando as demais telas (RN-07)
               nao -> levar a tela inicial do perfil
```

**Ponto crítico do passo 5**: os três casos de falha produzem a **mesma** resposta e o **mesmo
tempo de processamento**. Diferenciá-los permitiria descobrir quais e-mails existem no sistema.

**Ponto crítico do passo 3**: o atraso é calculado antes de verificar a senha, e aplica-se
inclusive a e-mails inexistentes. Aplicá-lo só a contas reais revelaria quais e-mails existem.

---

## 2. Fluxo de troca de senha

```text
ENTRADA: senha atual, nova senha, confirmacao

1. Exigir sessao valida
2. Verificar senha atual
   falha -> recusar
3. Validar nova senha
   +-- minimo de 8 caracteres          (RN-01)
   +-- ausente da lista de comuns      (RN-02)
   +-- diferente da anterior           (RN-03)
4. Gravar novo hash
5. Marcar precisaTrocarSenha como falso
6. Invalidar as demais sessoes do usuario   (RN-08)
7. Registrar evento ALTERACAO em auditoria, sem valores
```

**Passo 7**: a auditoria registra que a senha mudou, jamais o valor — nem o anterior nem o novo
(RN-34).

---

## 3. Fluxo de redefinição pelo dono

```text
ENTRADA: identificador do professor, senha temporaria

1. Exigir papel DONO
2. Verificar que o alvo tem papel PROFESSOR
   nao -> recusar (o dono nao redefine a senha de outro dono)
3. Validar a senha temporaria (RN-01, RN-02)
4. Gravar novo hash
5. Marcar precisaTrocarSenha como verdadeiro   (RN-06)
6. Invalidar todas as sessoes do professor
7. Registrar evento ALTERACAO em auditoria
```

**Limitação conhecida e aceita (Q3=A)**: não há caminho automático se o **dono** esquecer a
própria senha — exige intervenção técnica direta no banco. Está registrado como combinação
explícita a fazer com o cliente, e não como falha de desenho.

---

## 4. Fluxo de gestão de professores

```text
CRIAR
1. Exigir papel DONO
2. Validar dados; verificar e-mail nao utilizado   (RN-24)
3. Criar usuario com papel PROFESSOR, ativo, precisaTrocarSenha verdadeiro
4. Registrar evento CRIACAO

DESATIVAR
1. Exigir papel DONO
2. Se o alvo for DONO, verificar que nao e o ultimo ativo   (RN-25)
3. Marcar ativo como falso
4. Invalidar as sessoes do alvo
5. Registrar evento DESATIVACAO

REATIVAR
1. Exigir papel DONO
2. Marcar ativo como verdadeiro
3. Registrar evento ALTERACAO
```

---

## 5. Guardas de papel

| Guarda | Comportamento |
| ------ | ------------- |
| `requireUsuario` | Sessão válida e usuário ativo. Caso contrário, encerra a operação |
| `requireDono` | O acima, mais papel `DONO`. Caso contrário, registra acesso negado e encerra |
| `requireProfessor` | O acima, mais papel `PROFESSOR` |

**Comportamento comum**: as guardas **encerram a operação**, não devolvem falso. Não existe
caminho em que a operação prossiga após uma guarda falhar — a falha fecha o acesso (RN-17,
SECURITY-15).

**Reconferência**: o papel é lido do banco, não apenas do cookie (RN-23). Um usuário rebaixado
ou desativado perde o acesso na operação seguinte.

---

## 6. Estrutura do módulo restrito do professor

Estabelecida nesta unidade; suas consultas de fato surgem na U2.

```text
lib/db/professor/
  |
  +-- E o UNICO local cujas consultas o papel PROFESSOR pode acionar
  +-- Toda funcao recebe o identificador do professor como PRIMEIRO parametro
  +-- Toda funcao filtra por esse identificador dentro da propria consulta
  +-- Toda projecao e FIXA e MINIMA, declarada explicitamente
  +-- Nenhuma funcao aqui retorna entidade completa
```

### Por que a autorização entra na consulta

Se a verificação de "esta turma é deste professor?" ficasse fora da consulta, existiria uma
janela em que alguém escreve uma consulta nova e esquece a verificação. Com o filtro dentro da
consulta, **a consulta sem autorização não existe** — não há como escrevê-la errado sem
remover deliberadamente o parâmetro.

### Contrato de projeção

```text
AlunoNome   = { id, nome }
TurmaResumo = { id, nome, horario }
```

Um campo novo acrescentado a `Aluno` na U2 **não** aparece aqui. Torná-lo visível ao professor
exigiria alterar deliberadamente este arquivo — que é exatamente a barreira pretendida
(INV-06).

---

## 6.1 Escopo de unidade *(acrescentado em 31/07/2026)*

### Como o escopo é obtido

```text
Guarda de acesso (requireDono / requireProfessor)
  |
  +-- valida sessao e papel
  +-- carrega as unidades do usuario
  +-- resolve a unidade ativa
  |     uma unica unidade  -> resolve sozinha, sem escolha  (RN-47)
  |     varias unidades    -> usa a escolhida na sessao
  |
  +-- devolve { usuario, escopoUnidade }
```

### Por que o escopo vem da guarda, e não como parâmetro

`EscopoUnidade` é um tipo **sem construtor público**. Só as guardas o produzem. Consequência
prática: não existe forma de escrever uma consulta operacional sem escopo — o código não
compila.

É a mesma técnica da allow list do professor. Não se **proíbe** o erro por convenção; se
**impossibilita** o erro por construção. Uma consulta nova escrita distraidamente na U3 não
tem como esquecer o filtro de unidade, porque a assinatura o exige e só a guarda o fornece.

### Comportamento com uma única unidade

```text
Existe 1 unidade ativa?
  |
  +-- sim -> exigeSelecaoDeUnidade devolve falso
  |            interface nao mostra seletor
  |            escopo resolve automaticamente
  |            comportamento identico a um sistema sem multiplas unidades
  |
  +-- nao -> seletor visivel no cabecalho
               unidade ativa guardada na sessao
```

Esta é a resposta ao RF-58 e à RN-47. **A escola tem uma unidade hoje** — o recurso não pode
degradar a operação real.

---

## 7. Núcleo Dinheiro

| Operação | Comportamento |
| -------- | ------------- |
| `somar` | Soma inteiros. Lista vazia devolve zero |
| `subtrair` | Diferença entre inteiros |
| `paraCentavos` | Converte texto do usuário. Aceita `1.234,56`, `1234,56`, `1234.56`. Devolve nulo em formato irreconhecível — **nunca zero** (RN-39) |
| `formatarBRL` | Formata para exibição, apenas na renderização |
| `ehZero` | Identifica valor nulo; base da regra de isenção a partir da U2 |

**Ausência deliberada**: não existe operação que converta `Centavos` em decimal. Alguém que
precise dela está prestes a violar o INV-04.

---

## 8. Núcleo Calendário

| Operação | Comportamento |
| -------- | ------------- |
| `diaDaSemanaDe` | Dia da semana de uma data, no fuso da escola |
| `venceEm` | Indica se um dia de vencimento cai na data de referência |
| `resolverDiaDoMes` | Dia inexistente no mês resolve para o último dia (RN-45) |
| `limitesDoPeriodo` | Converte a seleção de período em intervalo de datas |
| `mesDeReferencia` | Mês de referência de uma data |

**Ausência deliberada**: nenhuma operação lê o relógio. Quem precisa de "agora" injeta a data
(RN-44). Sem isso, "quem vence hoje" seria impossível de testar de forma determinística.

---

## 9. Tela inicial mínima

```text
requireUsuario()
  |
  +-- papel DONO
  |     +-- area de vencimentos do dia -> estado vazio "nenhum vencimento hoje"
  |     +-- atalho de lancamento       -> desabilitado, com indicacao
  |     +-- navegacao completa
  |
  +-- papel PROFESSOR
        +-- area de turmas do dia -> estado vazio "nenhuma turma hoje"
        +-- navegacao restrita
```

Conforme Q8=B: as áreas já existem com estados vazios. As unidades seguintes **preenchem** em
vez de reorganizar, e os estados vazios permanecem válidos — a US-19 exige, como critério de
aceite, que o dono veja indicação clara quando não houver vencimentos no dia.

---

## 10. Propriedades testáveis (PBT-01)

| Componente | Propriedade | Categoria | Enforcement |
| ---------- | ----------- | --------- | ----------- |
| Dinheiro | `somar` é comutativa: a ordem dos valores não altera o total | Invariante | PBT-03 ✅ |
| Dinheiro | `somar` é associativa: o agrupamento não altera o total | Invariante | PBT-03 ✅ |
| Dinheiro | `somar` de lista vazia é zero | Invariante | PBT-03 ✅ |
| Dinheiro | `paraCentavos` → `formatarBRL` preserva o valor, para toda entrada válida | Round-trip | PBT-02 ✅ |
| Dinheiro | `paraCentavos` nunca devolve zero para entrada inválida — devolve nulo | Invariante | PBT-03 ✅ |
| Calendário | Toda data mapeia para exatamente um dia da semana | Invariante | PBT-03 ✅ |
| Calendário | `resolverDiaDoMes` sempre devolve data existente, para qualquer dia de 1 a 31 e qualquer mês | Invariante | PBT-03 ✅ |
| Calendário | `limitesDoPeriodo` sempre devolve início menor ou igual ao fim | Invariante | PBT-03 ✅ |
| Auditoria | Nenhuma serialização contém campo sensível, para qualquer entidade gerada | Invariante | PBT-03 ✅ |
| Autenticação | Falha por e-mail inexistente e falha por senha incorreta produzem resposta indistinguível | Invariante | PBT-03 ✅ |
| Unidades | Nenhuma consulta escopada retorna registro fora das unidades do usuário, para qualquer conjunto gerado de usuários, unidades e registros | Invariante | PBT-03 ✅ |
| Unidades | Com uma única unidade, o resultado de qualquer consulta é idêntico ao de um sistema sem escopo de unidade | Invariante | PBT-03 ✅ |

**Componentes sem propriedade identificada**: gestão de usuários e tela inicial — operações de
cadastro e renderização, sem transformação algorítmica. Registrado conforme exige o modo
Parcial da extensão.

### Geradores necessários (PBT-07)

| Gerador | Restrições de domínio |
| ------- | --------------------- |
| `Centavos` | Inteiro não negativo, com faixa realista de valores de mensalidade |
| Entrada monetária textual | Formatos brasileiros válidos e inválidos, incluindo separadores mistos |
| `Date` | Faixa realista, cobrindo viradas de mês, anos bissextos e meses de 28 a 31 dias |
| Entidade sensível | Estrutura com campos proibidos, para verificar o filtro da auditoria |

Geradores primitivos crus não satisfazem o PBT-07 — `paraCentavos` testado apenas com texto
aleatório nunca encontraria o caso de separador misto.
