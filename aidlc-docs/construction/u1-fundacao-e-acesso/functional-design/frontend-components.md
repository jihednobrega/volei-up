# Componentes de Interface — U1 Fundação e Acesso

**Estágio**: CONSTRUCTION — Functional Design (U1)
**Gerado em**: 2026-07-31T19:04:51Z

**Premissa transversal**: mobile-first. Toda tela nasce para o celular e se adapta ao desktop
(RNF-01, INV do Technical Environment). O dono opera **em pé, com uma mão, às vezes no sol**.

---

## 1. Hierarquia de componentes

```text
app/
├── login/
│   └── PaginaLogin
│       └── FormularioLogin              cliente
│           └── CampoSenha               cliente
│
├── trocar-senha/
│   └── PaginaTrocarSenha
│       └── FormularioTrocarSenha        cliente
│           ├── CampoSenha               cliente
│           └── IndicadorForcaSenha      cliente
│
└── (app)/
    ├── LayoutApp                        servidor
    │   ├── CabecalhoApp                 servidor
    │   ├── NavegacaoPorPapel            servidor
    │   └── BotaoSair                    cliente
    │
    ├── page.tsx  ->  TelaInicial        servidor
    │   ├── PainelDono                   servidor
    │   │   ├── AreaVencimentos          servidor  (estado vazio na U1)
    │   │   └── AtalhoLancamento         servidor  (desabilitado na U1)
    │   └── PainelProfessor              servidor
    │       └── AreaTurmasDoDia          servidor  (estado vazio na U1)
    │
    └── usuarios/
        ├── page.tsx -> PaginaUsuarios   servidor
        │   ├── ListaUsuarios            servidor
        │   └── BotaoNovoUsuario         cliente
        ├── ModalNovoUsuario             cliente
        ├── ModalRedefinirSenha          cliente
        └── ModalConfirmarDesativacao    cliente
```

**Regra aplicada**: `"use client"` apenas onde há interatividade real — formulário, modal,
botão com ação. Listas e painéis são componentes de servidor.

---

## 2. Propriedades e estado

### FormularioLogin

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `destinoAposEntrada?: string` — rota pretendida antes do redirecionamento |
| Estado local | `email`, `senha`, `enviando`, `erro` |
| Ação acionada | `autenticar(formData)` |
| Validação no cliente | E-mail preenchido e com formato plausível; senha preenchida. **Apenas experiência** — a decisão é do servidor |

### FormularioTrocarSenha

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `obrigatoria: boolean` — verdadeiro quando vindo de `precisaTrocarSenha` |
| Estado local | `senhaAtual`, `novaSenha`, `confirmacao`, `enviando`, `erro` |
| Ação acionada | `trocarSenha(formData)` |
| Validação no cliente | Mínimo de 8 caracteres; confirmação coincidente |
| Comportamento | Quando `obrigatoria`, não exibe caminho de saída além de sair do sistema |

### ListaUsuarios

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `usuarios: UsuarioResumo[]` — `{ id, nome, email, papel, ativo }` |
| Estado | Nenhum. Componente de servidor |
| Observação | O e-mail é exibido; nenhum outro dado pessoal existe nesta entidade |

### ModalNovoUsuario

| Aspecto | Definição |
| ------- | --------- |
| Estado local | `nome`, `email`, `senhaInicial`, `enviando`, `erro` |
| Ação acionada | `cadastrarProfessor(formData)` |
| Comportamento | Ao concluir, exibe orientação de que o professor deverá trocar a senha no primeiro acesso |

### TelaInicial

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `usuario: { nome, papel }` |
| Estado | Nenhum. Componente de servidor |
| Comportamento | Renderiza `PainelDono` ou `PainelProfessor` conforme o papel |

---

## 2.1 Componentes de unidade *(acrescentado em 31/07/2026)*

```text
(app)/
├── CabecalhoApp
│   └── SeletorUnidade              cliente  — RENDERIZADO SÓ COM 2+ UNIDADES
│
└── unidades/
    ├── page.tsx -> PaginaUnidades  servidor
    │   └── ListaUnidades           servidor
    ├── ModalNovaUnidade            cliente
    └── ModalVinculosUsuario        cliente
```

### SeletorUnidade

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `unidades: UnidadeResumo[]`, `ativa: string` |
| Renderização | **Não renderiza** quando há apenas uma unidade (RN-47, RF-58) |
| Ação acionada | `alternarUnidadeAtiva(unidadeId)` |
| Comportamento | Ao alternar, todas as telas passam a refletir a unidade escolhida |

### ModalVinculosUsuario

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `usuario: UsuarioResumo`, `unidades: UnidadeResumo[]`, `vinculadas: string[]` |
| Ação acionada | `definirUnidadesDoUsuario` |
| Validação | Ao menos uma unidade selecionada (RN-50) |

> **Decisão de interface**: o `SeletorUnidade` não é escondido por CSS nem desabilitado — ele
> **não é renderizado**. Com uma unidade, o conceito não existe para o usuário. A tela do dono
> da escola hoje é exatamente a mesma que seria sem o recurso.

---

## 3. Fluxos de interação

### Entrada no sistema

```text
PaginaLogin
  -> preenche e-mail e senha
  -> aciona entrar
     |
     +-- erro          -> mensagem generica, campos preservados, foco no primeiro campo
     +-- troca exigida -> PaginaTrocarSenha (sem saida ate concluir)
     +-- sucesso       -> TelaInicial do perfil, ou destino pretendido
```

### Cadastro de professor

```text
PaginaUsuarios
  -> aciona novo usuario
  -> ModalNovoUsuario: nome, e-mail, senha inicial
  -> confirma
     |
     +-- e-mail em uso -> mensagem no campo, modal permanece aberto
     +-- sucesso       -> modal fecha, lista atualiza, confirmacao visivel
```

### Desativação

```text
ListaUsuarios
  -> aciona desativar
  -> ModalConfirmarDesativacao (nome em destaque)
  -> confirma
     |
     +-- ultimo dono ativo -> recusa explicando o motivo
     +-- sucesso           -> lista atualiza mostrando o estado inativo
```

**Padrão de confirmação**: toda ação destrutiva ou de difícil reversão exige confirmação
explícita, com o alvo nomeado. O dono opera em movimento e com pressa — toque acidental é
cenário real, não hipótese.

---

## 4. Validação de formulário

| Campo | Cliente | Servidor |
| ----- | ------- | -------- |
| E-mail | Preenchido, formato plausível | Formato, unicidade, normalização (RN-24) |
| Senha na entrada | Preenchida | Verificação contra o hash |
| Nova senha | Mínimo de 8, confirmação coincidente | RN-01, RN-02, RN-03 |
| Nome | Preenchido | Mínimo de 3 caracteres |

**Princípio**: a validação de cliente existe para dar retorno imediato. A do servidor é a que
decide. Nenhuma regra vive **apenas** no cliente (RNF-11, SECURITY-05).

---

## 5. Ações de servidor por componente

| Componente | Ação | Guarda |
| ---------- | ---- | ------ |
| `FormularioLogin` | `autenticar` | Pública |
| `FormularioTrocarSenha` | `trocarSenha` | `requireUsuario` |
| `BotaoSair` | `encerrarSessao` | `requireUsuario` |
| `ModalNovoUsuario` | `cadastrarProfessor` | `requireDono` |
| `ModalRedefinirSenha` | `redefinirSenhaProfessor` | `requireDono` |
| `ModalConfirmarDesativacao` | `alterarAtivacaoUsuario` | `requireDono` |

`autenticar` é a única ação pública do sistema — e é justamente por isso que concentra a
proteção contra força bruta (RN-12).

---

## 6. Acessibilidade e uso em movimento

| Requisito | Aplicação |
| --------- | --------- |
| Alvo de toque mínimo de 44px | Todo botão, item de lista e campo |
| Rótulo em todo campo | Rótulo visível, não apenas texto de exemplo |
| Contraste mínimo AA | Inclusive nos estados desabilitados e nos textos de estado vazio |
| Navegação por teclado | Ordem de foco coerente; modal prende o foco e fecha com Escape |
| Erro associado ao campo | Vinculado programaticamente, anunciado por leitor de tela |
| Legibilidade sob sol | Contraste elevado no conteúdo principal; evitar cinza-claro sobre branco |
| Operação com uma mão | Ações principais na metade inferior da tela, ao alcance do polegar |

As duas últimas linhas não são convencionais em documento de acessibilidade — estão aqui porque
o contexto real de uso é a beira de uma quadra, ao ar livre.

---

## 7. Estados vazios (Q8=B)

| Área | Texto na U1 | Evolução |
| ---- | ----------- | -------- |
| Vencimentos do dia | "Nenhum vencimento hoje" | Passa a listar matrículas na U4 |
| Atalho de lançamento | Desabilitado, com indicação de que não há matrículas | Ativado na U3 |
| Turmas do dia | "Nenhuma turma hoje" | Passa a listar turmas na U2 |
| Lista de usuários vazia | "Nenhum professor cadastrado ainda" | — |

Os estados vazios são construídos uma vez e **permanecem válidos** — na U4, o texto "nenhum
vencimento hoje" continua sendo exibido quando de fato não houver vencimentos, o que é critério
de aceite da US-19.

---

## 8. Cobertura das histórias

| História | Componentes |
| -------- | ----------- |
| US-01 Entrar no sistema | `PaginaLogin`, `FormularioLogin`, `PaginaTrocarSenha`, `BotaoSair` |
| US-02 Gerenciar professores | `PaginaUsuarios`, `ListaUsuarios`, os três modais |
| US-03 Restringir acesso do professor | `NavegacaoPorPapel`, `LayoutApp`, guardas em toda ação |
| US-19 Tela inicial mínima | `TelaInicial`, `PainelDono`, `PainelProfessor`, áreas com estado vazio |
| US-20 Auditoria | Sem interface nesta unidade — registro ocorre no servidor |

✅ As 5 histórias da U1 têm componentes de interface definidos, exceto US-20, que é
deliberadamente invisível ao usuário.
