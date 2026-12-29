"use client";

/* Assistente virtual Desiree — conversa guiada no navegador + captação de lead.
   Respostas prontas sobre os serviços e, como convite (sem barrar dúvidas),
   fluxo "Quero uma proposta": nome, empresa, necessidade e contato, com
   consentimento LGPD, enviado pela rota /api/contato (Resend no servidor).
   Nenhuma chave nesta página. */

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { FormEvent } from "react";

const WHATS = "https://wa.me/5551999999999";
const wa = (texto: string) => `${WHATS}?text=${encodeURIComponent(texto)}`;

type Resposta = { chaves: string[]; texto: string; link?: [string, string] };

const RESPOSTAS: Resposta[] = [
  { chaves: ["agente", "ia", "inteligencia artificial", "automacao", "chatbot"],
    texto: "Temos agentes de IA para todas as áreas profissionais: atendimento, vendas, financeiro, jurídico, RH, contabilidade e muito mais — trabalhando ao lado da sua equipe, sem tirar o lugar das pessoas. O suporte e a manutenção são em pacotes mensais, à parte.\n\nQuer ver como funcionaria na sua empresa?",
    link: ["/agentes-ia", "Conhecer os agentes de IA"] },
  { chaves: ["sil", "licitac", "edital", "pregao", "setor publico"],
    texto: "Na frente de licitações temos duas coisas: o SIL, nosso sistema para acompanhar editais, prazos e documentos, e a assessoria em licitações de TI — nós buscamos os editais, resumimos e apresentamos para você; a participação só acontece após a sua aprovação, sem garantia de habilitação ou vitória.",
    link: ["/licitacoes", "Como funciona a assessoria"] },
  { chaves: ["sic", "contab", "financeiro", "fiscal"],
    texto: "O SIC é o nosso sistema para contabilidade: financeiro, clientes e rotinas do escritório organizados em um só lugar, integrado ao SIL.",
    link: ["/sistemas", "Ver os sistemas"] },
  { chaves: ["sistema", "software", "rh", "closer", "vendas", "comercial"],
    texto: "Nossos sistemas próprios: SIL (licitações), SIC (contabilidade), DESIREE RH (pessoas e recrutamento) e DESIREE CLOSER (equipes comerciais).",
    link: ["/sistemas", "Ver os sistemas"] },
  { chaves: ["certificado", "certfacil", "e-cpf", "e-cnpj", "token"],
    texto: "Emitimos certificados digitais CERTFACIL (e-CPF e e-CNPJ) com atendimento próximo, para você não travar na hora de assinar e acessar os serviços.",
    link: ["/certificado-digital", "Certificado digital"] },
  { chaves: ["recrutamento", "selecao", "vaga", "contratar", "candidato"],
    texto: "Fazemos recrutamento e seleção tech e de vagas diversas: cuidamos da busca e da triagem para a sua empresa entrevistar quem realmente combina com a vaga.",
    link: ["/recrutamento", "Recrutamento e seleção"] },
  { chaves: ["credito", "serasa", "emprestimo", "financiamento", "capital de giro"],
    texto: "Fazemos a intermediação de crédito para empresas: analisamos o perfil da sua empresa com base em dados Serasa, orientamos como se apresentar melhor ao mercado de crédito e acompanhamos você até a proposta. A aprovação e as condições são sempre da instituição financeira, conforme a análise dela — sem promessa de liberação.",
    link: ["/credito-empresarial", "Crédito empresarial"] },
  { chaves: ["site", "sites", "pagina na internet", "presenca digital"],
    texto: "Criamos sites profissionais com presença digital de alto padrão: visual luxuoso, assistente virtual, formulário de contato e domínio próprio. Quer que eu registre seu contato para a equipe montar uma proposta?",
    link: ["/sistemas", "Ver sistemas e sites"] },
  { chaves: ["preco", "valor", "quanto custa", "orcamento", "investimento"],
    texto: "Os valores dependem do tamanho da operação e do que você precisa. Me chama no WhatsApp que montamos uma proposta sob medida, sem compromisso.",
    link: [wa("Olá, Desiree! Quero um orçamento da DESIREE SOVEREIGN LTX."), "Pedir orçamento no WhatsApp"] },
  { chaves: ["contato", "falar", "humano", "atendente", "telefone", "email", "apresentacao", "reuniao", "demonstracao", "demo"],
    texto: "Claro! Você fala com a nossa equipe no WhatsApp +55 51 99999-9999 ou pelo e-mail contato@suaempresa.com.br. Estamos em São Leopoldo/RS e atendemos online.",
    link: [wa("Olá, Desiree! Vim pelo site e quero falar com a equipe."), "Chamar no WhatsApp"] },
  { chaves: ["ola", "oi", "bom dia", "boa tarde", "boa noite"],
    texto: "Olá! Sou a Desiree, assistente virtual da DESIREE SOVEREIGN LTX. Posso te apresentar nossos agentes de IA, sistemas, licitações, certificado digital, recrutamento e crédito empresarial. Por onde quer começar?" },
];

const PADRAO: Resposta = {
  chaves: [],
  texto: "Entendi! Para eu te responder certinho sobre isso, o melhor é falar com a nossa equipe no WhatsApp — ou escolha um dos assuntos abaixo.",
  link: [wa("Olá, Desiree! Vim pelo site e tenho uma dúvida."), "Falar no WhatsApp"],
};

const ATALHOS = ["Quero uma proposta", "Agentes de IA", "Licitações e SIL", "Sistemas", "Certificado digital", "Recrutamento", "Crédito empresarial", "Falar no WhatsApp"];

const NECESSIDADES = ["Agentes de IA", "Licitações", "Certificado digital", "Recrutamento e R&S", "Crédito empresarial", "Sites e sistemas", "Outro"];

// Necessidade pré-preenchida conforme a página de onde a conversa começa.
const NECESSIDADE_POR_PAGINA: Record<string, string> = {
  "/agentes-ia": "Agentes de IA",
  "/licitacoes": "Licitações",
  "/certificado-digital": "Certificado digital",
  "/recrutamento": "Recrutamento e R&S",
  "/credito-empresarial": "Crédito empresarial",
  "/sistemas": "Sites e sistemas",
};

type Etapa = "nome" | "empresa" | "necessidade" | "contato" | "consentimento" | "enviando" | null;
type Lead = { nome: string; empresa: string; necessidade: string; contato: string };
const SAUDACAO = "Olá! Sou a Desiree, assistente virtual da DESIREE SOVEREIGN LTX. Como posso ajudar a sua empresa hoje?";

type Mensagem = { texto: string; minha: boolean; link?: [string, string] };

const normalizar = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function Assistente() {
  const caminho = usePathname() ?? "/";
  const [aberto, setAberto] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>(null);
  const [lead, setLead] = useState<Lead>({ nome: "", empresa: "", necessidade: "", contato: "" });
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const saudou = useRef(false);
  const mensagensRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = mensagensRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens, aberto]);

  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape" && aberto) {
        setAberto(false);
        botaoRef.current?.focus();
      }
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  function responder(pergunta: string) {
    const p = normalizar(pergunta);
    const achada = RESPOSTAS.find((r) => r.chaves.some((c) => p.includes(c))) ?? PADRAO;
    setTimeout(() => {
      setMensagens((m) => [...m, { texto: achada.texto, minha: false, link: achada.link }]);
    }, 450);
  }


  function falar(texto: string, link?: [string, string]) {
    setTimeout(() => setMensagens((m) => [...m, { texto, minha: false, link }]), 350);
  }

  function iniciarCaptura() {
    const pre = Object.entries(NECESSIDADE_POR_PAGINA).find(([rota]) =>
      caminho === rota || caminho.startsWith(`${rota}/`),
    )?.[1] ?? "";
    setLead({ nome: "", empresa: "", necessidade: pre, contato: "" });
    setEtapa("nome");
    falar("Que ótimo! Vou registrar seu contato para a equipe te chamar com uma proposta, sem compromisso. São só 4 perguntinhas rápidas.\n\nComo posso te chamar?");
  }

  function cancelarCaptura() {
    setEtapa(null);
    falar("Sem problema, não registrei nada. Posso te ajudar com alguma dúvida sobre nossos serviços?");
  }

  async function enviarLead(dados: Lead) {
    setEtapa("enviando");
    const ehEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.contato);
    const mensagem = [
      "Lead captado pela assistente virtual do site (Desiree).",
      `Nome: ${dados.nome}`,
      `Empresa: ${dados.empresa}`,
      `Necessidade: ${dados.necessidade}`,
      `Contato para retorno: ${dados.contato}`,
      `Página de origem: ${caminho}`,
      `Consentimento LGPD: autorizado pelo visitante na conversa em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} (horário de Brasília), para contato sobre a proposta solicitada.`,
    ].join("\n");
    const textoWhats = `Olá, sou ${dados.nome}, da ${dados.empresa}. Procuro ${dados.necessidade.toLowerCase()}. Vim pelo site da DESIREE SOVEREIGN LTX e quero uma proposta.`;
    try {
      const r = await fetch("/api/contato", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: dados.nome,
          empresa: dados.empresa,
          email: ehEmail ? dados.contato : "",
          telefone: ehEmail ? "" : dados.contato,
          assunto: "Lead assistente do site",
          mensagem,
          website: "",
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
      if (!r.ok || !j.ok) throw new Error(j.erro ?? "falha no envio");
      setEtapa(null);
      falar(
        `Pronto, ${dados.nome.split(" ")[0]}! Registrei seu contato e a equipe da DESIREE SOVEREIGN LTX vai te chamar. Se preferir adiantar, pode continuar agora pelo WhatsApp:`,
        [wa(textoWhats), "Continuar no WhatsApp"],
      );
    } catch {
      setEtapa(null);
      falar(
        "Não consegui registrar agora, mas não se preocupe: chama a gente no WhatsApp que a equipe te atende na hora, já com suas informações na mensagem.",
        [wa(textoWhats), "Enviar pelo WhatsApp"],
      );
    }
  }

  function avancarCaptura(resposta: string) {
    const t = resposta.trim();
    if (normalizar(t) === "cancelar") return cancelarCaptura();
    if (etapa === "nome") {
      if (t.length < 2) return falar("Me diz seu nome para eu te chamar certinho?");
      setLead((l) => ({ ...l, nome: t }));
      setEtapa("empresa");
      return falar(`Prazer, ${t.split(" ")[0]}! De qual empresa você fala?`);
    }
    if (etapa === "empresa") {
      if (t.length < 2) return falar("Qual é o nome da sua empresa? Se for profissional autônomo, pode escrever seu nome mesmo.");
      const dados = { ...lead, empresa: t };
      setLead(dados);
      if (dados.necessidade) {
        setEtapa("contato");
        return falar(`Anotado! Vi que você está na página de ${dados.necessidade.toLowerCase()}, então já deixei esse assunto registrado. Para a equipe te chamar, qual é o melhor contato: seu e-mail ou WhatsApp com DDD?`);
      }
      setEtapa("necessidade");
      return falar("O que você procura para a sua empresa? Pode tocar em uma opção abaixo ou escrever.");
    }
    if (etapa === "necessidade") {
      const dados = { ...lead, necessidade: t };
      setLead(dados);
      setEtapa("contato");
      return falar("Perfeito. Para a equipe te chamar, qual é o melhor contato: seu e-mail ou WhatsApp com DDD?");
    }
    if (etapa === "contato") {
      const ehEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t);
      const digitos = t.replace(/\D/g, "");
      if (!ehEmail && digitos.length < 10) {
        return falar("Esse contato não parece completo. Me passa um e-mail válido ou o WhatsApp com DDD, por favor?");
      }
      const dados = { ...lead, contato: t };
      setLead(dados);
      setEtapa("consentimento");
      return falar(
        `Só confirmar: ${dados.nome}, da ${dados.empresa}, procura ${dados.necessidade.toLowerCase()} e o retorno vai para ${dados.contato}.\n\nAo tocar em "Autorizo enviar", você concorda que a DESIREE SOVEREIGN LTX use esses dados só para te contatar sobre a proposta, conforme a Política de Privacidade do site. Pode pedir a exclusão quando quiser.`,
      );
    }
    if (etapa === "consentimento") {
      if (normalizar(t).includes("autorizo")) return void enviarLead(lead);
      if (normalizar(t).includes("whatsapp")) {
        setEtapa(null);
        const textoWhats = `Olá, sou ${lead.nome}, da ${lead.empresa}. Procuro ${lead.necessidade.toLowerCase()}. Vim pelo site da DESIREE SOVEREIGN LTX e quero uma proposta.`;
        return falar("Combinado! Toque abaixo e a mensagem já vai pronta para a equipe:", [wa(textoWhats), "Abrir WhatsApp"]);
      }
      return falar('Toque em "Autorizo enviar" para eu registrar, ou em "Prefiro WhatsApp" para continuar por lá.');
    }
  }

  function enviar(rotulo: string) {
    const t = rotulo.trim();
    if (!t) return;
    setMensagens((m) => [...m, { texto: t, minha: true }]);
    if (etapa && etapa !== "enviando") return avancarCaptura(t);
    if (normalizar(t) === "quero uma proposta") return iniciarCaptura();
    responder(t);
  }

  function aoEnviarForm(e: FormEvent) {
    e.preventDefault();
    enviar(texto);
    setTexto("");
  }

  function alternar() {
    if (!aberto) {
      if (!saudou.current) {
        saudou.current = true;
        setMensagens((m) => [...m, { texto: SAUDACAO, minha: false }]);
      }
      setAberto(true);
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setAberto(false);
      botaoRef.current?.focus();
    }
  }

  return (
    <>
      <button
        ref={botaoRef}
        className="desiree-botao"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={alternar}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/desiree-assistente.webp" alt="Desiree, assistente virtual da Desiree Sovereign LTX" />
        <span>
          Desiree<small>assistente virtual</small>
        </span>
      </button>
      <section
        className={`desiree-painel${aberto ? " aberto" : ""}`}
        role="dialog"
        aria-label="Conversa com a Desiree, assistente virtual"
      >
        <div className="desiree-cabeca">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/desiree-assistente.webp" alt="" />
          <div>
            <strong>Desiree</strong>
            <span>assistente virtual · DESIREE SOVEREIGN LTX</span>
          </div>
          <button className="desiree-fechar" type="button" aria-label="Fechar conversa" onClick={alternar}>
            &times;
          </button>
        </div>
        <div className="desiree-mensagens" aria-live="polite" ref={mensagensRef}>
          {mensagens.map((m, i) => (
            <div key={i} className={`desiree-msg ${m.minha ? "minha" : "dela"}`}>
              {m.texto}
              {m.link ? (
                <>
                  <br />
                  <a
                    href={m.link[0]}
                    {...(/^https?:/.test(m.link[0]) ? { target: "_blank", rel: "noopener" } : {})}
                  >
                    {m.link[1]} →
                  </a>
                </>
              ) : null}
            </div>
          ))}
        </div>
        <div className="desiree-atalhos">
          {(etapa === "necessidade"
            ? NECESSIDADES
            : etapa === "consentimento"
              ? ["Autorizo enviar", "Prefiro WhatsApp", "Cancelar"]
              : etapa
                ? ["Cancelar"]
                : ATALHOS
          ).map((rotulo) => (
            <button
              key={rotulo}
              type="button"
              className={rotulo === "Quero uma proposta" || rotulo === "Autorizo enviar" ? "destaque" : undefined}
              onClick={() => enviar(rotulo)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <form className="desiree-form" onSubmit={aoEnviarForm}>
          <input
            ref={inputRef}
            type="text"
            placeholder={
              etapa === "nome" ? "Seu nome..."
              : etapa === "empresa" ? "Nome da empresa..."
              : etapa === "contato" ? "E-mail ou WhatsApp com DDD..."
              : etapa ? "Escreva aqui..."
              : "Escreva sua dúvida..."
            }
            aria-label="Escreva sua dúvida"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit">Enviar</button>
        </form>
      </section>
    </>
  );
}
