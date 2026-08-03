# Proposta Comercial — Sistema de Gestão da Escola de Vôlei UP

**Cliente:** Escola de Vôlei UP
**Data:** 31 de julho de 2026
**Validade desta proposta:** 30 dias

---

## 1. O que entendi da sua necessidade

Hoje o controle da escola vive em planilhas de Excel — uma por turma, refeita todo mês.
Isso funcionou por um tempo, mas parou de funcionar: desde abril não é mais possível manter
o registro fiel. Na prática, isso significa não saber com segurança quem pagou, quanto cada
turma gera e se o mês fechou positivo.

Junto disso, há um problema operacional diário: um aluno pode treinar uma ou duas vezes por
semana, e o professor não tem como conferir quem realmente é da aula daquele dia.

Esta proposta cobre um sistema feito sob medida para resolver esses dois problemas.

---

## 2. O que será entregue

### Controle de alunos e turmas

- Cadastro de alunos, com dados do responsável (nome, contato e CPF) para menores de 18 anos
- Cadastro de turmas, com nível, professor, dias da semana e horário
- **Matrícula com escolha de dias:** o aluno entra numa turma e você define se ele treina uma
  ou duas vezes por semana, em quais dias
- **Lista da aula do dia:** o professor abre no celular e vê exatamente quem é da turma
  daquele dia

### Controle financeiro

- Registro de taxa de matrícula e de mensalidade
- **Valor da mensalidade conforme a frequência** — quem treina 2x paga diferente de quem
  treina 1x, e o sistema calcula certo
- **Lançamento rápido pelo celular:** recebeu o pagamento na quadra ou na rua, registra na
  hora, em poucos toques
- Aba de despesas, com descrição, valor, data e categoria
- **Relatório por turma:** quanto cada turma gerou no período
- Resultado do período: total recebido menos total de despesas

### Cobrança

- Lista de quem vence hoje, direto na tela inicial
- **Botão de aviso:** abre o WhatsApp com a mensagem de cobrança já escrita para aquele
  aluno. Um toque e a mensagem sai do seu número

### Acessos separados

- **Seu acesso:** completo, a tudo
- **Acesso do professor:** somente o nome dos alunos e a turma. Ele **não vê** valores,
  telefones, CPF nem qualquer outro dado. Essa restrição é aplicada no sistema, não apenas
  escondida da tela — atendendo à sua preocupação com a LGPD

### Múltiplas unidades

- Cadastro das unidades ou filiais da escola
- Definição de em quais unidades cada pessoa trabalha
- Alunos, turmas, matrículas e lançamentos separados por unidade
- Relatórios por unidade e consolidado

Se a escola tiver apenas uma unidade, **nada disso aparece na tela** — o sistema funciona
exatamente como se o recurso não existisse. Ele só se manifesta quando houver uma segunda.

### Feito para celular

O sistema é desenhado primeiro para o celular, porque é onde você vai usá-lo de verdade.
Funciona igualmente bem no computador.

---

## 3. O que NÃO está incluído

Listado com clareza para não haver mal-entendido depois. Todos são possíveis em fases
futuras, orçados à parte.

| Item | Observação |
| ---- | ---------- |
| Site institucional da escola | Fase seguinte |
| Acesso para alunos e responsáveis | Conforme combinado, o sistema é da escola nesta etapa |
| Pagamento online (Pix, cartão, cobrança recorrente) | O sistema registra pagamentos; não processa cobrança |
| Envio automático de WhatsApp | O aviso é disparado por você, com um toque. O envio 100% automático exige conta comercial junto ao WhatsApp e custo por mensagem |
| Registro de presença e frequência | O professor confere quem é da turma; não registra chamada |
| Migração do histórico financeiro anterior | Ver item 4 |
| Aplicativo para instalar na loja | O sistema é acessado pelo navegador do celular |
| ~~Controle de mais de uma unidade~~ | **Passou a fazer parte do escopo** — ver item 2 |

---

## 4. Sobre o histórico anterior

O sistema passa a ser a fonte de verdade **a partir da data em que a escola começar a
usá-lo**. O que ficou para trás nas planilhas não será importado nem reconstruído.

Isso é uma decisão deliberada e a favor de você: tentar recuperar meses de registro
incompleto contaminaria os números novos, e você voltaria a não confiar no que vê. O sistema
começa limpo e confiável a partir do dia um.

---

## 5. Como o trabalho acontece

Entrega em quatro marcos. Ao fim de cada um, você vê funcionando e aprova antes de seguir.

| Marco | Entrega | Prazo |
| ----- | ------- | ----- |
| 1 | Acesso ao sistema, cadastro de alunos e turmas | Semana 2 |
| 2 | Matrícula com dias e lista da aula do dia (professor já pode usar) | Semana 4 |
| 3 | Financeiro: pagamentos, despesas e relatórios | Semana 6 |
| 4 | Cobrança, ajustes finais, treinamento e entrega | Semana 8 |

Note que **a partir do marco 2 o professor já usa o sistema de verdade** — você não espera o
projeto inteiro terminar para começar a ter benefício.

---

## 6. Prazo

**8 semanas**, contadas a partir da assinatura e do envio das informações necessárias
(lista de turmas, horários, valores e identidade visual).

Atrasos no envio dessas informações deslocam o prazo na mesma proporção.

---

## 7. Investimento

### Desenvolvimento do sistema

> ⚠️ **VALOR A DEFINIR — revisão pendente (31/07/2026)**
>
> O valor original de **R$ 18.000,00** cobria o escopo levantado inicialmente. Desde então o
> escopo cresceu em dois momentos:
>
> | Origem | Acréscimo |
> | ------ | --------- |
> | Respostas de requisitos: dias livres por turma, aluno em múltiplas turmas, descontos e bolsas, vários professores, relatórios com período livre e comparação | 8 a 12 dias |
> | Múltiplas unidades | 6 a 10 dias |
> | **Total acumulado** | **14 a 22 dias** sobre uma base de 30 a 40 |
>
> Crescimento entre **45% e 60%**. Mantendo a proporção, a faixa correspondente seria de
> **R$ 26.000 a R$ 29.000** — número de referência, não recomendação fechada. O valor final e
> o parcelamento são decisão do desenvolvedor, e devem ser acordados com o cliente **antes do
> início da geração de código**.
>
> As parcelas abaixo refletem o valor original e precisam ser recalculadas.

**R$ 18.000,00** *(valor original — a revisar)*

Pagamento em quatro parcelas, atreladas aos marcos:

| Parcela | Momento | Valor |
| ------- | ------- | ----- |
| 1 | Na assinatura | R$ 5.400,00 (30%) |
| 2 | Aprovação do marco 2 | R$ 4.200,00 |
| 3 | Aprovação do marco 3 | R$ 4.200,00 |
| 4 | Entrega final | R$ 4.200,00 |

### Custos mensais de operação

Pagos diretamente pela escola, em contas no nome dela. **Não são minha receita** — são o
custo de manter o sistema no ar com segurança.

| Item | Valor aproximado |
| ---- | ---------------- |
| Hospedagem do sistema | US$ 20/mês |
| Banco de dados com backup automático | US$ 25/mês |
| Domínio próprio | ~R$ 50/ano |

O banco de dados em plano pago não é luxo: é o que garante **backup automático** do
financeiro e do cadastro da escola. Sem ele, uma falha significa perder tudo.

---

## 8. Garantia

**90 dias** após a entrega final, cobrindo correção de qualquer defeito no que foi
entregue, sem custo.

A garantia cobre defeito. Não cobre funcionalidade nova nem mudança de regra do negócio —
esses casos são orçados à parte.

---

## 9. Manutenção mensal (opcional)

**R$ 500,00/mês**

- Acompanhamento do sistema no ar
- Correções e pequenos ajustes
- Suporte por WhatsApp em dias úteis
- Prioridade sobre demandas novas

Contratação opcional, iniciando após o período de garantia. Pode ser cancelada a qualquer
momento, com aviso de 30 dias.

---

## 10. Fases futuras

Já mapeadas, orçadas quando fizerem sentido para a escola:

| Fase | Conteúdo |
| ---- | -------- |
| 2 | Site institucional com captação de novos alunos |
| 3 | Acesso para alunos e responsáveis consultarem os próprios pagamentos |
| 4 | Pagamento online (Pix e cartão) e cobrança automática |
| 5 | Registro de presença e histórico de frequência |

---

## 11. Condições

**Mudanças de escopo.** O que está no item 2 é o que será entregue. Novas necessidades
durante o projeto são bem-vindas e serão tratadas de duas formas: substituindo algo de valor
equivalente, ou orçadas como adicional. O que não fazemos é acrescentar sem ajustar prazo ou
valor — é isso que garante a entrega na data combinada.

**Propriedade.** Quitado o pagamento, o sistema e o código-fonte são da escola. Componentes
genéricos e não específicos do negócio permanecem reutilizáveis por mim em outros projetos.

**Dados e LGPD.** O sistema armazena dados pessoais, inclusive de menores de idade. Será
construído com acesso controlado, restrição de visibilidade por perfil e registro de quem
fez cada lançamento. A escola, como controladora dos dados, é responsável por obter o
consentimento dos responsáveis no ato da matrícula.

**Contas e serviços.** Hospedagem, banco de dados e domínio serão contratados em nome da
escola. Isso garante que o sistema pertença a ela de fato, sem depender de mim para
continuar no ar.

---

## 12. Próximos passos

1. Você revisa esta proposta e tira dúvidas
2. Aceite e assinatura
3. Envio das informações da escola (turmas, horários, valores, logo)
4. Início do desenvolvimento

---

*Proposta válida por 30 dias a partir da data de emissão.*
