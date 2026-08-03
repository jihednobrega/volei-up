# Regras de Negócio — U1 Fundação e Acesso

**Estágio**: CONSTRUCTION — Functional Design (U1)
**Gerado em**: 2026-07-31T19:04:51Z

Formato: identificador · condição · consequência. Toda regra é verificável.

---

## 1. Senha

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-01** | Senha com menos de 8 caracteres | Recusada, com mensagem indicando o mínimo |
| **RN-02** | Senha presente na lista de senhas comuns e comprometidas | Recusada, com orientação para escolher outra (SECURITY-12) |
| **RN-03** | Senha igual à anterior, na troca | Recusada |
| **RN-04** | Senha armazenada | Sempre como hash adaptativo. A senha em claro nunca é persistida, registrada em log ou incluída em resposta |
| **RN-05** | Usuário criado pelo dono | `precisaTrocarSenha` recebe verdadeiro (Q2=B) |
| **RN-06** | Senha redefinida pelo dono | `precisaTrocarSenha` recebe verdadeiro (Q3=A) |
| **RN-07** | Usuário com `precisaTrocarSenha` verdadeiro entra no sistema | É levado à troca de senha e não alcança nenhuma outra tela até concluí-la |
| **RN-08** | Senha trocada com sucesso | Todas as sessões daquele usuário são invalidadas, exceto a corrente |

> **RN-02, nota de implementação**: a verificação usa uma lista local das senhas mais comuns.
> Consulta a serviço externo de vazamentos não está no escopo e acrescentaria dependência de
> rede ao fluxo de entrada.

---

## 2. Autenticação

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-09** | E-mail não existe, ou senha incorreta | Mensagem **genérica** de credenciais inválidas. A resposta não revela qual dos dois falhou |
| **RN-10** | Usuário existe porém está inativo | Mesma mensagem genérica da RN-09. A resposta não revela que a conta existe |
| **RN-11** | Tentativa de entrada, com sucesso ou sem | Registrada em `TentativaAcesso` e em `RegistroAuditoria` |
| **RN-12** | Tentativas malsucedidas acumuladas para um e-mail dentro da janela de avaliação | Aplica-se atraso progressivo antes de processar a tentativa seguinte (Q4=A) |
| **RN-13** | Entrada bem-sucedida | Contagem de falhas daquele e-mail é zerada |
| **RN-14** | Atraso progressivo | Nunca bloqueia a conta em definitivo. O usuário legítimo sempre consegue entrar, aguardando |
| **RN-15** | Usuário com MFA ativo apresenta credenciais válidas | Segundo fator é exigido antes de a sessão ser criada |
| **RN-16** | Usuário desativado com sessão aberta | Perde o acesso na operação seguinte, sem aguardar a expiração do cookie |

### Escala do atraso progressivo (RN-12)

| Falhas na janela | Atraso aplicado |
| ---------------: | --------------- |
| 1 a 2 | Nenhum |
| 3 | 2 segundos |
| 4 | 4 segundos |
| 5 | 8 segundos |
| 6 ou mais | 30 segundos, valor máximo |

O teto existe para que a regra continue sendo atraso, e não bloqueio disfarçado — o que
reintroduziria o vetor de negação de serviço que a decisão Q4=A evitou.

---

## 3. Autorização

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-17** | Qualquer operação que leia ou altere dado protegido | Passa por guarda de papel **no servidor**, dentro da própria operação |
| **RN-18** | Papel `PROFESSOR` acessa consulta fora do módulo restrito | Acesso negado e evento registrado |
| **RN-19** | Papel `PROFESSOR` acessa tela ou operação exclusiva do dono | Acesso negado e evento registrado |
| **RN-20** | Consulta do módulo restrito retorna dados de aluno | Projeção limitada a identificador e nome. Nenhum outro campo (INV-06) |
| **RN-21** | Consulta do módulo restrito | Recebe o identificador do professor como parâmetro e filtra por ele. A autorização é parte da consulta |
| **RN-22** | Middleware de rota autoriza a navegação | **Não** substitui a guarda dentro da operação. As duas coexistem |
| **RN-23** | Papel do usuário na sessão | Reconferido no servidor a cada operação, nunca aceito apenas pelo conteúdo do cookie |

---

## 4. Gestão de usuários

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-24** | Cadastro de professor com e-mail já existente | Recusado, com mensagem específica |
| **RN-25** | Tentativa de desativar o último usuário ativo com papel `DONO` | Recusada. O sistema nunca fica sem administrador |
| **RN-26** | Professor desativado | Não entra no sistema; seu registro permanece para integridade da auditoria |
| **RN-27** | Exclusão definitiva de usuário | Não existe operação de exclusão. Apenas desativação |
| **RN-28** | Criação, alteração ou desativação de usuário | Registrada em auditoria com autor e data/hora |
| **RN-29** | Papel `PROFESSOR` acessa a tela de gestão de usuários | Acesso negado |

---

## 4.1 Unidades *(acrescentado em 31/07/2026)*

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-46** | Instalação do sistema | Uma unidade padrão é criada automaticamente e o dono é vinculado a ela (RF-58) |
| **RN-47** | Existe apenas uma unidade ativa | O conceito de unidade **não aparece** na interface. Nenhuma etapa de seleção é apresentada |
| **RN-48** | Tentativa de inativar a última unidade ativa | Recusada |
| **RN-49** | Unidade com alunos, turmas ou lançamentos | Não pode ser excluída. Apenas inativada |
| **RN-50** | Criação de usuário | Exige vínculo a ao menos uma unidade (RF-53) |
| **RN-51** | Qualquer consulta de dado operacional | Escopada pelas unidades do usuário autenticado, **no servidor** (INV-08, RF-54) |
| **RN-52** | Usuário tenta acessar dado de unidade à qual não está vinculado, inclusive informando o identificador diretamente | Acesso negado e evento registrado |
| **RN-53** | Usuário vinculado a mais de uma unidade | Pode alternar a unidade ativa. A escolha vale para todas as telas (RF-55) |
| **RN-54** | Registro operacional criado | Recebe a unidade ativa. Nunca fica sem unidade, nunca pertence a mais de uma |
| **RN-55** | Professor consulta turmas | Restrito às turmas da unidade à qual está vinculado (RF-57) |

> **RN-47 é a regra que protege a adoção.** A escola tem uma unidade hoje. Se o recurso
> introduzisse uma etapa de seleção na operação diária, pioraria o produto real em nome de um
> cenário hipotético — e comprometeria a meta de três toques do RNF-02.

> **RN-51, nota de implementação**: o escopo é um tipo produzido exclusivamente pelas guardas de
> acesso, sem construtor público. Uma consulta operacional sem escopo de unidade não é
> expressável — mesma técnica da allow list do professor: impossibilitar o erro em vez de
> proibi-lo.

---

## 5. Auditoria

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-30** | Qualquer evento de acesso: entrada, falha, saída, acesso negado | Registrado |
| **RN-31** | Alteração financeira ou de matrícula *(a partir da U2 e U3)* | Registrada com valores anterior e novo (Q7=C) |
| **RN-32** | Alteração de cadastro que não seja financeira nem de matrícula | Registrada apenas com metadados |
| **RN-33** | Serialização de valor anterior ou novo | Filtrada por **lista de permissão** de campos. Campo novo nasce fora do registro |
| **RN-34** | Senha, hash de senha, CPF, telefone ou segredo de MFA | **Nunca** aparecem em registro de auditoria, em nenhum campo |
| **RN-35** | Registro de auditoria criado | Não pode ser alterado nem removido pela aplicação (SECURITY-14) |
| **RN-36** | Falha ao gravar auditoria numa operação crítica | A operação inteira falha. Não se persiste alteração financeira sem rastro |

> **RN-36** merece atenção: a alternativa — gravar a alteração e ignorar a falha de auditoria —
> produziria alteração financeira sem autor conhecido, exatamente o que o SECURITY-13 existe
> para impedir.

---

## 6. Valores monetários

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-37** | Qualquer valor monetário no sistema | Representado como inteiro em centavos (INV-04) |
| **RN-38** | Entrada de valor pelo usuário | Convertida para centavos no servidor. Aceita `1.234,56`, `1234,56` e `1234.56` |
| **RN-39** | Entrada monetária em formato irreconhecível | Recusada, com mensagem específica. **Nunca** convertida silenciosamente para zero |
| **RN-40** | Valor monetário negativo | Recusado em toda entrada do sistema |
| **RN-41** | Exibição de valor | Formatado em real brasileiro apenas no momento da renderização |

---

## 7. Datas e fuso

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-42** | Determinação de "hoje" ou do dia da semana | Sempre no fuso `America/Sao_Paulo` (INV-05) |
| **RN-43** | Persistência de data e hora | Em UTC. A conversão para o fuso da escola ocorre na interpretação |
| **RN-44** | Função de domínio que depende do tempo | Recebe a data de referência como parâmetro. **Nunca** lê o relógio internamente |
| **RN-45** | Dia de vencimento inexistente no mês, como 31 em fevereiro | Resolvido para o último dia daquele mês |

> **RN-45** só produz efeito a partir da U2, quando existirem matrículas com dia de vencimento.
> A função é construída e testada aqui.

---

## 8. Cenários de erro

| Cenário | Comportamento |
| ------- | ------------- |
| Credenciais inválidas | Mensagem genérica; tentativa registrada; atraso aplicado conforme RN-12 |
| Sessão expirada | Redirecionamento para a entrada, preservando o destino pretendido |
| Acesso negado por papel | Mensagem clara de permissão insuficiente; evento registrado |
| Falha de validação de formulário | Retorno com mensagem específica por campo (Q5 do Application Design: erro esperado é retorno) |
| Falha inesperada de banco ou rede | Exceção capturada pelo tratador global; mensagem **genérica** ao usuário; detalhe registrado internamente (RNF-17, SECURITY-15) |
| Falha ao gravar auditoria | Operação inteira falha (RN-36) |
| E-mail duplicado no cadastro | Mensagem específica indicando que o e-mail já está em uso |

**Princípio transversal**: em qualquer falha, o acesso fecha. Nenhum caminho de erro concede
permissão, contorna validação ou expõe detalhe interno ao usuário final.

---

## 9. Casos de borda

| Caso | Tratamento |
| ---- | ---------- |
| E-mail com maiúsculas ou espaços | Normalizado para minúsculas e sem espaços antes de comparar |
| Entrada simultânea em dois dispositivos | Permitida. Sessões independentes |
| Troca de senha durante sessão ativa em outro dispositivo | A outra sessão é invalidada (RN-08) |
| Dono tenta desativar a si próprio | Recusado se for o último dono ativo (RN-25) |
| Valor monetário zero | Aceito. Representa isenção a partir da U2 |
| Valor monetário com mais de duas casas decimais | Recusado, com mensagem específica |
| Data de referência em horário de verão | Irrelevante — o fuso brasileiro não observa horário de verão desde 2019 |
| MFA ativado e o aparelho perdido | O dono redefine o acesso do professor (RN-06). Se o próprio dono perder, exige intervenção técnica — limitação conhecida da decisão Q3=A |

---

## 10. Rastreabilidade

| História | Regras |
| -------- | ------ |
| US-01 Entrar no sistema | RN-09 a RN-16, RN-42 |
| US-02 Gerenciar professores | RN-05, RN-06, RN-24 a RN-29 |
| US-03 Restringir acesso do professor | RN-17 a RN-23, RN-29 |
| US-19 Tela inicial | RN-07, RN-17 |
| US-20 Auditoria | RN-11, RN-28, RN-30 a RN-36 |

| Regra de segurança | Regras de negócio correspondentes |
| ------------------ | --------------------------------- |
| SECURITY-08 | RN-17 a RN-23 |
| SECURITY-12 | RN-01 a RN-08, RN-12 a RN-15 |
| SECURITY-13 | RN-28, RN-31 a RN-36 |
| SECURITY-14 | RN-30, RN-35 |
| SECURITY-15 | Seção 8 completa |
| SECURITY-03 | RN-04, RN-34 |
