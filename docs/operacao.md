# Operação — Provisionamento e Implantação

Escrito para que **outro desenvolvedor** consiga assumir o sistema (NFR-42, NFR-43).

Se algo aqui não for suficiente para alguém que nunca viu o projeto, é falha deste documento,
não da pessoa.

---

## 1. Ambientes

| Ambiente | Origem | Banco | Quem acessa |
| -------- | ------ | ----- | ----------- |
| Desenvolvimento | Máquina local | Local ou ramo do Neon | Desenvolvedor |
| Homologação | Ramo `main` | Próprio, massa sintética | Desenvolvedor e **cliente** |
| Produção | Etiqueta de versão | Próprio, dados reais | Cliente e professores |

**Nenhuma implantação em produção sem validação prévia em homologação.**

---

## 2. Provisionamento

Criação manual, documentada. A infraestrutura são três recursos — descrevê-los como código
custaria mais tempo do que criá-los.

### 2.1 Banco de dados (Neon)

1. Criar projeto, região **São Paulo** (`sa-east-1`)
2. Plano **pago** — o gratuito não tem backup com retenção, e o sistema guarda o financeiro da
   escola
3. Criar dois bancos: `homologacao` e `producao`
4. Confirmar backup automático diário, retenção mínima de 7 dias
5. Copiar **duas** cadeias de conexão de cada banco:
   - a **com pool** (`-pooler` no host) → `DATABASE_URL`
   - a **direta** → `DIRECT_URL`

> ⚠️ Trocar as duas causa esgotamento de conexões em produção, sob carga, de forma
> intermitente e difícil de diagnosticar. É o erro mais comum desta combinação.

### 2.2 Aplicação (Vercel)

1. Criar projeto, importando o repositório
2. Plano **Pro** — o Hobby **veda uso comercial**, e este é sistema de cliente
3. Região de execução: **São Paulo** (`gru1`), já fixada em `vercel.json`
4. Configurar as variáveis de ambiente por ambiente (seção 3)
5. Conferir que o agendamento da rotina de alertas aparece no painel

> ⚠️ Aplicação e banco devem ficar na **mesma região**. Cada tela faz várias consultas contra
> um orçamento de menos de um segundo; separá-los consome esse orçamento em latência de rede.

### 2.3 Domínio

1. Registrar **em nome da escola**, não no seu
2. Apontar para a Vercel
3. Confirmar emissão automática do certificado

> Um domínio no seu nome significa que, no dia em que a relação terminar, o sistema da escola
> depende de você renovar um registro.

---

## 3. Variáveis de ambiente

Todas listadas em `.env.example`. Nenhuma tem valor real no repositório.

| Variável | Onde obter |
| -------- | ---------- |
| `DATABASE_URL` | Neon, cadeia **com pool** |
| `DIRECT_URL` | Neon, cadeia **direta** |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_URL` | URL pública do ambiente |
| `CRON_SECRET` | `openssl rand -base64 32` |
| `ALERT_RECIPIENT_EMAIL` | **Seu** e-mail, não o do cliente |
| `ALERT_SENDER_EMAIL` | Remetente verificado no provedor |
| `ALERT_EMAIL_API_KEY` | Provedor de e-mail transacional |
| `SEED_*` | Definidos por você na primeira carga |

---

## 4. Primeira carga

```bash
pnpm db:deploy   # aplica as migrações
pnpm db:seed     # cria a filial padrão e o primeiro administrador
```

A semente cria uma filial e um usuário `OWNER` obrigado a trocar a senha no primeiro acesso.

**Execute a semente uma única vez por ambiente.** Depois disso, novos acessos são criados pela
própria interface.

---

## 5. Implantação

```text
COMMIT
   |
   +-- Portao de CI: lint, tipos, testes, auditoria, SBOM
   |     qualquer falha bloqueia
   |
   +-- Migracao de banco       <- ANTES da aplicacao
   |
   +-- Implantacao
   |
   +-- Verificacao pos-implantacao
```

**A migração vem antes da implantação.** O inverso colocaria no ar um código que espera colunas
ainda inexistentes.

### Janela

Implantações acontecem **fora do horário de aula**. O compromisso de disponibilidade é durante
os treinos.

---

## 6. Migrações de banco

| Unidade | Situação |
| ------- | -------- |
| U1 | Livre — o banco pode ser recriado |
| U2 em diante | **Migração obrigatória**, dados reais em produção |

### Regras

- Toda migração é versionada em `prisma/migrations/` e commitada
- Aplicada em homologação antes de produção, sem exceção
- Migração destrutiva exige **backup verificado imediatamente antes**
- Alteração de coluna com dados: acrescentar → popular → remover, em três passos
- Nenhuma migração executada manualmente em produção

### ⚠️ Nunca reverter migração com dados reais

Reverter esquema significa perder o que foi escrito depois dele. Diante de falha em produção
com migração aplicada, o caminho é **corrigir avançando**, com nova migração.

---

## 7. Verificação pós-implantação

- [ ] Dono entra no sistema
- [ ] Professor entra no sistema
- [ ] Professor não alcança `/users` nem `/branches`
- [ ] Nenhum erro novo nos registros da primeira hora
- [ ] A rotina de alertas executou no horário previsto

---

## 8. Recuperação

**RTO 4 horas · RPO 24 horas.**

```text
1. IDENTIFICAR    aplicacao, banco ou plataforma
2. COMUNICAR      avisar o cliente, com estimativa
3. RESTAURAR
     aplicacao  -> reverter para a versao anterior
     banco      -> restaurar o backup mais recente
     plataforma -> aguardar
4. VERIFICAR      entrada, tela inicial, lancamento
5. COMUNICAR      confirmar e INFORMAR A PERDA, se houver
6. REGISTRAR      causa e acao
```

### O passo 5 não é opcional

Com RPO de 24 horas, uma restauração **pode perder os lançamentos do dia**. O cliente precisa
saber exatamente qual período foi perdido, para relançar o que lembrar.

Omitir isso seria pior que a perda: ele confiaria em números incompletos sem saber.

---

## 9. Alertas de segurança

A rotina roda a cada hora e consulta a tabela de auditoria.

| Condição | Limiar na janela de 1h |
| -------- | ---------------------- |
| Falhas para o mesmo e-mail | 10 |
| Falhas no total | 40 |
| Acessos negados | 3 |
| Limite por origem acionado | 1 |

**Destinatário: você, não o cliente.** O dono da escola não sabe o que fazer com "12 falhas de
autenticação na última hora", e alerta que ninguém interpreta é ruído — que treina as pessoas a
ignorarem alertas, inclusive os que importam.

---

## 10. Custos recorrentes

Contratados **em nome da escola**.

| Item | Aproximado |
| ---- | ---------- |
| Vercel Pro | US$ 20/mês |
| Neon, plano pago | US$ 25/mês |
| Domínio | ~R$ 50/ano |
| E-mail transacional | Faixa gratuita atende |

Não contratados, deliberadamente: serviço externo de registros, serviço de rate limiting,
monitoramento por transação. Cada um é um custo que o cliente não paga e uma dependência que um
sucessor não precisa entender.

---

## 11. Data de corte

Quando a **U3 entrar em produção**, registre a data:

- em `aidlc-docs/aidlc-state.md`
- por escrito ao cliente

É a fronteira do INV-07 e tem significado contratual: separa o que o sistema garante do que
permaneceu nas planilhas.

---

## 12. Limitação conhecida

**Não há recuperação automática de senha para o dono.** Se ele esquecer a dele, é necessária
intervenção técnica direta no banco.

Foi uma decisão consciente, para não acrescentar serviço de e-mail ao escopo. **Combine isso
explicitamente com o cliente** — do contrário vira chamado de emergência num sábado.
