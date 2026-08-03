# Perguntas de Esclarecimento — Functional Design U3

**Gerado em**: 2026-08-01T02:00:00Z

As 11 respostas estão coerentes **individualmente**. O cruzamento entre elas expôs duas
lacunas — nenhuma é contradição sua; são detalhes que as respostas combinadas deixam em aberto
e que eu não devo decidir sozinho porque mudam comportamento visível.

---

## Ambiguidade 1 — Quando o aviso de pagamento repetido deve aparecer

**Origem**: Q1 = A (pagamento parcial existe) cruzada com Q3 = B (avisar quando já houver
pagamento no mês).

Com pagamento parcial aceito, **um segundo pagamento no mesmo mês passa a ser rotina** — é o
complemento dos R$ 50,00 que faltavam. A Q3, como está redigida, dispararia o aviso justamente
nesse caso corriqueiro.

Um aviso que aparece na operação normal deixa de ser aviso: o dono aprende a tocar "confirmar"
sem ler, e no dia do lançamento realmente duplicado ele confirma do mesmo jeito.

### Clarification Question 1 — Gatilho do aviso

A) **Avisar só quando o mês já estiver quitado** (soma dos pagamentos ≥ valor em vigor). No caso
parcial, a tela de lançamento mostra "faltam R$ 50,00" como informação, sem etapa de confirmação

B) **Avisar sempre que existir qualquer pagamento** naquele mês, inclusive parcial

C) **Avisar sempre, com textos diferentes** — "faltam R$ 50,00" no caso parcial e "mês já
quitado" no caso cheio, ambos exigindo confirmação

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A  — autorizado em conversa ("Segue", 2026-08-01), adotando a recomendação

> **Recomendação: A.** Preserva o valor do aviso reservando-o para o caso que merece atenção, e
> não acrescenta toque ao fluxo dos três toques da US-14.
>
> A informação do que falta continua na tela — o dono vê "faltam R$ 50,00" ao escolher o mês,
> sem ter que responder nada.
>
> A opção C parece a mais informativa e é a que mais desgasta: transforma o complemento de
> pagamento, que é rotina, numa pergunta.

---

## Ambiguidade 2 — Onde vive a data de corte ⚠️

**Origem**: Q10 = B (aceitar lançamento anterior à data de corte, com aviso).

Para avisar, o sistema precisa **saber** qual é a data de corte. Hoje ela não existe em lugar
nenhum: o `unit-of-work.md` diz que deve ser "registrada formalmente quando ocorrer", e o
`aidlc-state.md` tem o campo reservado em branco.

Ela é a fronteira contratual entre o que o sistema garante e o que ficou nas planilhas. Onde ela
é guardada determina quem consegue movê-la — e mover a data de corte muda, retroativamente, o
que o sistema afirma garantir.

### Clarification Question 2 — Armazenamento da data de corte

A) **Variável de ambiente**, definida na implantação e exibida em tela apenas para leitura

B) **Registro no banco**, gravado uma única vez na entrada em produção e **não editável** pela
interface — para alterá-la é preciso intervenção técnica deliberada

C) **Registro no banco editável pelo dono**, caso ele queira ajustar depois

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B  — autorizado em conversa ("Segue", 2026-08-01), adotando a recomendação

> **Recomendação: B.** É dado do negócio e pertence ao banco, junto do resto — sobrevive a
> reimplantação e aparece em consulta como qualquer outro registro.
>
> A opção A tem um risco silencioso: uma variável de ambiente alterada no painel da Vercel muda
> a fronteira contratual sem deixar rastro no sistema nem no audit.
>
> A opção C entrega ao dono um botão cujo efeito ele não tem como prever — mover a data para trás
> faria o sistema passar a afirmar que garante meses que ele nunca teve. Se um dia precisar
> mudar, que seja uma decisão consciente e assistida, não um campo de formulário.

---

## Ponto que eu resolvi sozinho, para registro

**Taxa de matrícula cobrada uma única vez** (US-11) cruzada com Q5 = A (a taxa é um pagamento
com tipo próprio e **sem** mês de referência).

A verificação de repetição da Q3 é por matrícula **e mês de referência** — e a taxa não tem mês.
Ela ficaria fora dessa verificação por construção.

Vou escrever uma regra separada: **uma taxa de matrícula por matrícula**, verificada por tipo em
vez de por mês. Não trago como pergunta porque a US-11 já determina o comportamento ("fica claro
que a taxa já foi paga"); é só uma consequência técnica de como a Q5 modelou a taxa.

Se discordar, me diga e trato como pergunta.
