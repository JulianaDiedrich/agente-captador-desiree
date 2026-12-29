# Agente Captador de Clientes — Assistente Virtual do Site

Assistente virtual guiada que transforma visita ao site em **lead qualificado**, sem custo de ferramenta: responde dúvidas com respostas prontas e, como convite (sem barrar quem só quer informação), coleta nome, empresa, necessidade e contato, com consentimento LGPD, e entrega o lead no e-mail da empresa.

Projeto real em produção no site da **DESIREE SOVEREIGN LTX** (www.desireesovereignltx.com.br), desenvolvido por **Juliana Diedrich**.

![Assistente captadora em ação](docs/captura-assistente.png)

## Como funciona

1. **Dúvidas guiadas** — botões de atalho e campo livre com respostas prontas por serviço (agentes de IA, licitações, certificado digital, recrutamento, crédito empresarial, sites e sistemas).
2. **"Quero uma proposta"** — fluxo de captação em 4 perguntas curtas: nome → empresa → necessidade (botões) → contato (e-mail ou WhatsApp com DDD).
3. **Necessidade pré-preenchida** — quem abre a conversa a partir da página de um serviço já entra com o assunto registrado.
4. **Consentimento LGPD** — antes de enviar, a assistente resume os dados e pede autorização explícita, com link para a Política de Privacidade. O consentimento vai registrado no lead, com data e hora.
5. **Entrega do lead** — rota de servidor envia o lead por e-mail (Resend) com assunto identificável `[Lead assistente do site] Nome`, página de origem e reply-to do visitante quando ele deixa e-mail.
6. **Continuidade no WhatsApp** — ao final, botão abre o WhatsApp da empresa com a mensagem já montada ("Olá, sou [nome], da [empresa]. Procuro [necessidade]..."). Se o envio falhar, o visitante é direcionado ao WhatsApp sem perder as informações.

## Tecnologias

- **Next.js** (App Router) + **React** + **TypeScript**
- Rota de API no servidor (`app/api/contato/route.ts`) com validação, honeypot anti-robô e limite básico por IP
- **Resend** para envio de e-mail transacional (plano gratuito)
- CSS próprio, sem biblioteca de UI; acessível (diálogo com `aria-label`, foco, tecla Esc, `prefers-reduced-motion`)

## Segurança e privacidade

- Nenhuma chave no código do navegador: a chave do Resend vive só em variável de ambiente no servidor (`RESEND_API_KEY`).
- Dados do lead usados só para contato sobre a proposta solicitada, com consentimento registrado (LGPD).
- Este repositório é a versão de portfólio: telefone e e-mails reais foram trocados por exemplos (`5551999999999`, `contato@suaempresa.com.br`).

## Como rodar

Pré-requisito: um projeto Next.js existente.

1. Copie `components/AssistenteCaptadora.tsx` para o seu projeto e importe no layout.
2. Copie `app/api/contato/route.ts` e `app/assistente.css` (importe o CSS no layout; ajuste as variáveis de cor `--petroleo`, `--dourado` etc. ao seu tema).
3. Troque o WhatsApp de exemplo e os e-mails pelos da sua empresa.
4. Crie a conta gratuita no Resend, verifique seu domínio e configure a variável `RESEND_API_KEY` no servidor (veja `.env.example`).
5. `npm run dev` e teste o fluxo "Quero uma proposta".

## Estrutura

```
components/AssistenteCaptadora.tsx   # conversa guiada + fluxo de captação
app/api/contato/route.ts             # validação e envio do lead (servidor)
app/assistente.css                   # visual do painel de conversa
docs/captura-assistente.png          # captura do agente em produção
```

---

Feito pela DESIREE SOVEREIGN LTX — tecnologia ao lado das pessoas: a IA não tira o lugar de ninguém, acrescenta no crescimento da empresa.
