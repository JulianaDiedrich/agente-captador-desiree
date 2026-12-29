import { NextResponse } from "next/server";

// Rota de servidor do formulário de contato.
// Envia o e-mail pelo Resend usando SOMENTE a variável de ambiente
// RESEND_API_KEY (configurada na Vercel; nunca no código).
// Remetente: site@suaempresa.com.br (endereço do domínio
// verificado no Resend, reservado aos envios automáticos do site).
// Destinatário: contato@suaempresa.com.br, com reply-to do cliente.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DESTINATARIO = "contato@suaempresa.com.br";
const REMETENTE = "DESIREE SOVEREIGN LTX <site@suaempresa.com.br>";

const ASSUNTOS = [
  "Agentes de IA",
  "Sistemas (SIL, SIC, RH, CLOSER)",
  "Assessoria em licitações de TI",
  "Certificado digital CERTFACIL",
  "Recrutamento e seleção",
  "Crédito empresarial",
  "Site profissional",
  "Lead assistente do site",
  "Outro",
] as const;

const LIMITES = {
  nome: 120,
  empresa: 160,
  email: 254,
  telefone: 40,
  mensagem: 5000,
} as const;

// Limite básico por IP (em memória da instância; em ambiente serverless
// cada instância tem o seu contador — é uma barreira simples, somada ao
// honeypot, não um rate limit distribuído).
const JANELA_MS = 10 * 60 * 1000;
const MAX_POR_JANELA = 5;
const enviosPorIp = new Map<string, number[]>();

function dentroDoLimite(ip: string): boolean {
  const agora = Date.now();
  const recentes = (enviosPorIp.get(ip) ?? []).filter(
    (t) => agora - t < JANELA_MS,
  );
  if (recentes.length >= MAX_POR_JANELA) {
    enviosPorIp.set(ip, recentes);
    return false;
  }
  recentes.push(agora);
  enviosPorIp.set(ip, recentes);
  // Evita crescimento sem fim do mapa em instância de vida longa.
  if (enviosPorIp.size > 1000) {
    for (const [chave, tempos] of enviosPorIp) {
      if (tempos.every((t) => agora - t >= JANELA_MS)) {
        enviosPorIp.delete(chave);
      }
    }
  }
  return true;
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

// Remove quebras de linha de campos usados em cabeçalho/assunto.
function linhaUnica(valor: string): string {
  return valor.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function erro(mensagem: string, status: number) {
  return NextResponse.json({ ok: false, erro: mensagem }, { status });
}

export async function POST(request: Request) {
  let corpo: Record<string, unknown>;
  try {
    const dados: unknown = await request.json();
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      return erro("Dados inválidos. Confira o formulário e tente de novo.", 400);
    }
    corpo = dados as Record<string, unknown>;
  } catch {
    return erro("Dados inválidos. Confira o formulário e tente de novo.", 400);
  }

  // Honeypot: campo invisível que só robôs preenchem. Responde sucesso
  // sem enviar nada, para não dar pista ao robô.
  if (texto(corpo.website)) {
    return NextResponse.json({ ok: true });
  }

  const nome = linhaUnica(texto(corpo.nome));
  const empresa = linhaUnica(texto(corpo.empresa));
  const email = linhaUnica(texto(corpo.email)).toLowerCase();
  const telefone = linhaUnica(texto(corpo.telefone));
  const assunto = linhaUnica(texto(corpo.assunto));
  const mensagem = texto(corpo.mensagem);

  if (!nome || nome.length > LIMITES.nome) {
    return erro("Informe o seu nome.", 400);
  }
  if (empresa.length > LIMITES.empresa) {
    return erro("O nome da empresa ficou longo demais.", 400);
  }
  // Lead da assistente pode deixar só o WhatsApp; nesse caso o e-mail é
  // opcional, mas um dos dois contatos precisa existir e ser válido.
  if (email && (email.length > LIMITES.email || !EMAIL_RE.test(email))) {
    return erro("Informe um e-mail válido para podermos responder.", 400);
  }
  if (!email && telefone.replace(/\D/g, "").length < 10) {
    return erro("Informe um e-mail válido ou um WhatsApp com DDD.", 400);
  }
  if (telefone.length > LIMITES.telefone) {
    return erro("O telefone ficou longo demais.", 400);
  }
  if (!(ASSUNTOS as readonly string[]).includes(assunto)) {
    return erro("Escolha um assunto válido.", 400);
  }
  if (!mensagem || mensagem.length > LIMITES.mensagem) {
    return erro("Escreva a sua mensagem (até 5.000 caracteres).", 400);
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "desconhecido";
  if (!dentroDoLimite(ip)) {
    return erro(
      "Muitas mensagens em pouco tempo. Aguarde alguns minutos ou chame no WhatsApp.",
      429,
    );
  }

  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    console.error("RESEND_API_KEY não configurada no servidor.");
    return erro(
      "O envio pelo site está temporariamente indisponível. Chame no WhatsApp ou escreva para contato@suaempresa.com.br.",
      503,
    );
  }

  const linhas = [
    `Nome: ${nome}`,
    empresa ? `Empresa: ${empresa}` : null,
    email ? `E-mail: ${email}` : null,
    telefone ? `Telefone/WhatsApp: ${telefone}` : null,
    `Assunto: ${assunto}`,
    "",
    "Mensagem:",
    mensagem,
  ].filter((linha): linha is string => linha !== null);

  const textoPuro = linhas.join("\n");
  const html = [
    "<h2>Nova mensagem pelo site</h2>",
    `<p><strong>Nome:</strong> ${escaparHtml(nome)}</p>`,
    empresa ? `<p><strong>Empresa:</strong> ${escaparHtml(empresa)}</p>` : "",
    email ? `<p><strong>E-mail:</strong> ${escaparHtml(email)}</p>` : "",
    telefone
      ? `<p><strong>Telefone/WhatsApp:</strong> ${escaparHtml(telefone)}</p>`
      : "",
    `<p><strong>Assunto:</strong> ${escaparHtml(assunto)}</p>`,
    "<p><strong>Mensagem:</strong></p>",
    `<p>${escaparHtml(mensagem).replace(/\n/g, "<br />")}</p>`,
  ].join("\n");

  const controle = new AbortController();
  const tempoLimite = setTimeout(() => controle.abort(), 10_000);
  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: REMETENTE,
        to: [DESTINATARIO],
        ...(email ? { reply_to: email } : {}),
        subject:
          assunto === "Lead assistente do site"
            ? `[Lead assistente do site] ${nome}`
            : `[Site] ${assunto} — ${nome}`,
        text: textoPuro,
        html,
      }),
      signal: controle.signal,
    });

    if (!resposta.ok) {
      // Não expõe detalhe do provedor ao visitante; registra no servidor.
      console.error(
        "Resend recusou o envio:",
        resposta.status,
        await resposta.text().catch(() => ""),
      );
      return erro(
        "Não conseguimos enviar agora. Tente de novo em instantes ou chame no WhatsApp.",
        502,
      );
    }
  } catch (e) {
    console.error("Falha ao chamar o Resend:", e);
    return erro(
      "Não conseguimos enviar agora. Tente de novo em instantes ou chame no WhatsApp.",
      502,
    );
  } finally {
    clearTimeout(tempoLimite);
  }

  return NextResponse.json({ ok: true });
}
