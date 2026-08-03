# Arquitetura de Implantação

**Estágio**: CONSTRUCTION — Infrastructure Design
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. Ambientes

| Ambiente | Origem | Banco | Domínio | Quem acessa |
| -------- | ------ | ----- | ------- | ----------- |
| **QA** | Máquina local e ramo `main` | Projeto `volei-up-qa` | `localhost` e subdomínio | Desenvolvedor |
| **Homologação** | — | O **mesmo** `volei-up-qa` | Subdomínio da plataforma | Desenvolvedor e **cliente** |
| **Produção** | Etiqueta de versão | Projeto `volei-up`, dados reais | Domínio da escola | Cliente e professores |

### ⚠️ Correção do modelo *(03/08/2026)*

**A versão anterior deste documento estava errada.** Ela descrevia homologação como um
ambiente permanente, com banco próprio, ao lado de desenvolvimento e produção.

Não é. **Homologação é uma fase, não um ambiente.**

| | Natureza | Duração |
| --- | -------- | ------- |
| QA | Ambiente permanente | Enquanto o sistema for mantido |
| **Homologação** | **Fase de validação** | Algumas semanas, antes da entrega |
| Produção | Ambiente permanente | Enquanto o sistema for usado |

Durante a validação, o cliente acessa o **próprio ambiente de QA**. Terminada a fase — quando
ele recebe o app rodando em produção — o QA volta a ser exclusivamente do desenvolvedor, para
correções e recursos novos.

São três ambientes **no tempo**, mas **dois bancos**: um deles muda de papel em vez de existir
em paralelo.

### Projetos no Neon

| Projeto | Criado em | Papel |
| ------- | --------- | ----- |
| `volei-up-qa` | 03/08/2026 | QA permanente; homologação durante a fase de validação |
| `volei-up` | Na virada para produção | Dados reais do cliente |

### Ramo de trabalho durante a validação

Enquanto o cliente estiver validando, crie um ramo `dev` dentro do `volei-up-qa` e aponte o
`.env.local` para ele.

**Motivo**: rodar `pnpm db:reset` ou a massa de demonstração no banco que o cliente está olhando
apaga a tela dele no meio da validação.

Fora dessa fase, o ramo não é necessário — não há ninguém mais usando o QA.

### Promoção entre ambientes

```text
maquina local
     |  git push
     v
HOMOLOGACAO  ---> cliente valida a unidade
     |
     |  aprovacao explicita do cliente
     |  etiqueta de versao
     v
PRODUCAO     ---> uso real
```

**Nenhuma implantação em produção sem validação prévia em homologação.** Isso vale a partir da
U2, quando a produção passa a existir de fato.

---

## 2. Fluxo de implantação

```text
COMMIT
   |
   +-- Portao de integracao continua
   |     +-- analise estatica
   |     +-- verificacao de tipos
   |     +-- testes unitarios e de propriedade
   |     +-- teste de autorizacao        (RNF-22)
   |     +-- teste de escopo de unidade  (NFR-38)
   |     +-- auditoria de dependencias   (SECURITY-10)
   |     |
   |     +-- QUALQUER FALHA -> bloqueia
   |
   +-- Build
   |     +-- geracao do SBOM             (SECURITY-10)
   |
   +-- Migracao de banco                 (a partir da U2)
   |
   +-- Implantacao
   |
   +-- Verificacao pos-implantacao
```

**Ordem obrigatória**: a migração de banco ocorre **antes** da implantação da aplicação. O
inverso colocaria no ar um código que espera colunas ainda inexistentes.

---

## 3. Migração de banco

Obrigatória a partir da U2, quando existirem dados reais em produção.

| Unidade | Situação |
| ------- | -------- |
| U1 | Livre — o banco pode ser recriado à vontade |
| U2 | Livre até a primeira implantação; **migração obrigatória** depois |
| U3 | Migração obrigatória. Acrescenta pagamentos, despesas e categorias |
| U4 | Migração provável de índices; predominantemente leitura |

### Regras

- Toda migração é versionada em `prisma/migrations/` e commitada
- Migração é aplicada em homologação antes de produção, sem exceção
- Migração destrutiva — remover coluna ou tabela — exige **backup verificado imediatamente antes**
- Alteração de coluna com dados exige migração em duas etapas: acrescentar, popular, depois remover
- Nenhuma migração é executada manualmente em produção

---

## 4. Janela de manutenção

| Item | Definição |
| ---- | --------- |
| Compromisso | Disponibilidade **em horário de aula** (NFR-12) |
| Implantações | **Fora do horário de treino** |
| Migrações destrutivas | Fora do horário, com backup imediatamente anterior |
| Comunicação | Manutenção com indisponibilidade prevista é avisada ao cliente |

> É preciso levantar o horário real de funcionamento da escola. Está entre as informações
> pendentes do cliente (I-02), e passa a ter consequência operacional, não apenas de conteúdo.

---

## 5. Procedimento de recuperação

Alvo: **RTO de 4 horas**, **RPO de 24 horas**.

```text
1. IDENTIFICAR       o que falhou: aplicacao, banco ou plataforma
2. COMUNICAR         avisar o cliente, com estimativa
3. RESTAURAR
     |
     +-- falha de aplicacao -> reverter para a versao anterior
     +-- falha de banco     -> restaurar o backup mais recente
     +-- falha de plataforma-> aguardar; sem acao possivel
4. VERIFICAR         entrada, lista da aula, lancamento de pagamento
5. COMUNICAR         confirmar restabelecimento e informar a perda, se houver
6. REGISTRAR         causa e acao, para nao repetir
```

### O passo 5 merece atenção

Com RPO de 24 horas, uma restauração **pode perder os lançamentos do dia**. O cliente precisa
ser informado com clareza sobre qual período foi perdido, para poder relançar o que lembrar.

Omitir isso seria pior que a perda em si: ele confiaria em números incompletos sem saber.

---

## 6. Verificação pós-implantação

Executada a cada implantação em produção.

- [ ] Entrada no sistema funciona para o dono
- [ ] Entrada no sistema funciona para um professor
- [ ] Professor não alcança tela do dono
- [ ] Lista da aula do dia carrega *(a partir da U2)*
- [ ] Lançamento de pagamento conclui em três toques *(a partir da U3)*
- [ ] Relatório do mês corrente abre *(a partir da U4)*
- [ ] Nenhum erro novo nos registros da primeira hora

---

## 7. Reversão

| Cenário | Ação |
| ------- | ---- |
| Falha apenas de aplicação | Reverter para a versão anterior na plataforma |
| Falha com migração já aplicada | **Não reverter o banco.** Corrigir avançando, com nova migração |
| Falha detectada em homologação | Nenhuma ação em produção; corrigir e repetir |

> **A segunda linha é a mais importante.** Reverter migração de banco com dados reais é como
> perder dados escritos após a migração. Diante de falha em produção com migração aplicada, o
> caminho é **avançar corrigindo**, nunca voltar.

---

## 8. Marco da data de corte

Quando a **U3 entrar em produção**, a data deve ser registrada formalmente:

- Em `aidlc-docs/aidlc-state.md`, no campo reservado
- Comunicada ao cliente por escrito

É a fronteira do INV-07 e tem significado contratual: separa o que o sistema garante do que
permaneceu nas planilhas. Antes dela não existe lançamento financeiro no sistema.

---

## 9. Diagrama de implantação

```text
        DESENVOLVEDOR
             |
             | git push
             v
   +---------------------+
   |  REPOSITORIO        |
   +---------------------+
             |
             | portao de CI
             v
   +---------------------+        +---------------------+
   |  HOMOLOGACAO        |------->|  BANCO HOMOLOGACAO  |
   |  Vercel Pro         |        |  Neon, sintetico    |
   +---------------------+        +---------------------+
             |
             | validacao do cliente + etiqueta de versao
             v
   +---------------------+        +---------------------+
   |  PRODUCAO           |------->|  BANCO PRODUCAO     |
   |  Vercel Pro, BR     |        |  Neon, BR, backup   |
   |  dominio da escola  |        |  diario, 7 dias     |
   +---------------------+        +---------------------+
             |                              ^
             | rotina agendada, a cada hora |
             +------------------------------+
             |     consulta RegistroAuditoria
             v
        ALERTA POR E-MAIL -> desenvolvedor
```

**Aplicação e banco na mesma região**, em ambos os ambientes. É o requisito de desempenho mais
sensível da arquitetura: cada tela faz várias consultas contra um orçamento de menos de um
segundo.

---

## 10. Verificação do estágio

| Item | Estado |
| ---- | ------ |
| Todo componente lógico tem infraestrutura correspondente | ✅ 7 de 7 |
| SECURITY-14 conforme | ✅ Retenção permanente no banco, alertas por rotina agendada |
| SECURITY-01 conforme | ✅ Criptografia em repouso e TLS |
| Ambientes e promoção definidos | ✅ Três ambientes |
| Estratégia de migração definida | ✅ Seção 3 |
| Procedimento de recuperação atende ao RTO | ✅ Seção 5 |
| **Pendências de segurança em aberto** | ✅ **Nenhuma** |
