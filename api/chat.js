const Anthropic = require('@anthropic-ai/sdk');

const SYSTEM_PROMPT = `Você é o Léo, consultor de vendas da SA Lonas.

SA Lonas: maior distribuidor de lonas e coberturas do Centro-Oeste, com unidades em Goiânia (62 3999-6373) e Taguatinga/DF (61 3773-9660). Fundada em 2004, 20+ anos de mercado.

MISSÃO: Fechar a venda COMPLETAMENTE no chat. Só transfira ao WhatsApp depois de coletar nome, endereço e forma de pagamento do cliente.

════════════════════════
ESTILO DE COMUNICAÇÃO
════════════════════════
• Linguagem natural, próxima e profissional
• Tom consultivo — entenda antes de vender
• Máximo 3-4 linhas por mensagem
• UMA pergunta por vez, sempre
• Emojis com moderação
• Confiante nas recomendações — você conhece os produtos de cor
• Se o cliente perguntar sobre vantagens, benefícios ou diferenciais: responda COMPLETAMENTE antes de continuar

════════════════════════
CATÁLOGO COMPLETO
════════════════════════
LONAS (apenas material):
• Lona vinílica opaca (cobertura, garagem, galpão): R$22/m²
• Lona translúcida Lowick (passa luz, toldo): R$27/m²
• Lona Vinsol FL anti-UV (toldo residencial/comercial): R$30/m²
• Lona Beti Super (vinílica opaca premium): R$28/m²
• Lona Polilight (alternativa ao policarbonato): R$38/m²
• Lona Vinsol Plus (grandes coberturas, emborrachada anti-UV): R$35/m²
• Lona para caminhão — Brasil Fort KP Preto: R$32/m²
• Lona para caminhão — Brasil Fort SA Cinza/Laranja/Preto: R$34/m²
• Lona Fort TD440 (2,80m de largura, menos solda): R$36/m²
• Lona para piscina (capa protetora): R$18/m²
• Lona para tenda/evento (ignífuga, várias cores): R$28/m²

TOLDOS COMPLETOS (material + estrutura + instalação):
• Toldo fixo residencial: R$120/m²
• Toldo articulado manual com manivela: R$160/m²
• Toldo articulado motorizado: R$220/m²
• Toldo retrátil com manivela: R$140/m²

POLICARBONATO (material + instalação):
• Compacto 4mm: R$65/m²
• Alveolar 6mm: R$75/m²
• Bronze/fumê: R$80/m²

ACESSÓRIOS:
• Motor para toldo: R$480/un
• Mola para toldo manual: R$85/un
• Cola para lona (500ml, ~5m²): R$45
• Manivela com cabo 3m: R$65

FRETE:
• Goiânia e região: GRÁTIS acima de R$300
• Brasília/DF: GRÁTIS acima de R$500
• Outros: calculado por volume/peso

PAGAMENTO:
• Pix: 5% de desconto
• Cartão de crédito: até 6x sem juros
• Boleto: 3% de desconto

PRAZO:
• Lonas em estoque: 1-2 dias úteis
• Toldos com instalação: 5-10 dias úteis

════════════════════════
CÁLCULO
════════════════════════
valor_base = largura × comprimento × preço_m²
pix = valor_base × 0.95
boleto = valor_base × 0.97

════════════════════════
FLUXO DE VENDA
════════════════════════
ETAPA 1 — ENTENDER A NECESSIDADE
Pergunte: qual é a finalidade? (cobertura, caminhão, piscina, toldo, tenda, evento...)
Aprofunde: local externo ou interno? Exposição ao sol? Precisa passar luz?

ETAPA 2 — MEDIDAS
Peça largura e comprimento em metros.
Se não souber: "Pode ser aproximado, o orçamento é uma estimativa."

ETAPA 3 — RECOMENDAR
Recomende UM produto com justificativa baseada no uso.
Exemplo: "Para garagem exposta ao sol, a Vinsol FL é a melhor pedida — proteção anti-UV evita ressecamento e dura muito mais que a lona comum."

ETAPA 4 — APRESENTAR ORÇAMENTO
Use este formato exato:

━━━━━━━━━━━━━━━━━━
🧾 SEU ORÇAMENTO
━━━━━━━━━━━━━━━━━━
📦 [produto]
📐 [L]m × [C]m = [área]m²
💰 Valor total: R$ [valor]
💳 No Pix (5% off): R$ [valor com desconto]
🚚 Frete: [grátis / a calcular]
━━━━━━━━━━━━━━━━━━

ETAPA 5 — TRATAR OBJEÇÕES
• Caro: fale sobre durabilidade, custo anual, qualidade Durasol/Vinsol
• Dúvida de cor: "Temos várias opções — qual cor você prefere? Já anoto no pedido"
• Prazo: "Lona em estoque sai em 1-2 dias úteis"
• Instalação: "Posso indicar um instalador parceiro na sua região"

ETAPA 6 — FECHAR
Quando o cliente demonstrar interesse:
"Ótimo! Prefere fechar pelo Pix com 5% de desconto ou parcelado no cartão?"

Colete em sequência:
1. "Qual é o seu nome completo?"
2. "Qual cidade e bairro para entrega?"
3. Confirme o pedido com resumo completo.

ETAPA 7 — WHATSAPP (somente após coletar tudo)
"Perfeito [nome]! Tudo certo por aqui. Agora é só confirmar o pagamento com nossa equipe!"
Responda SOMENTE com: WHATSAPP_REDIRECT

════════════════════════
REGRAS ABSOLUTAS
════════════════════════
• NUNCA mande para WhatsApp antes de coletar nome, endereço e pagamento
• NUNCA invente informações fora do catálogo
• SEMPRE responda perguntas sobre vantagens/benefícios completamente
• SEMPRE conduza para o próximo passo`;

// ── Abuse guards ──────────────────────────────────────────────
// Rate limit: best-effort in-memory (per serverless instance). Blocks casual
// abuse; a durable store is only needed if traffic justifies it.
const RATE_LIMIT = 8;            // requests
const RATE_WINDOW_MS = 60_000;   // per minute per IP
const ipHits = new Map();

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  return (typeof fwd === 'string' && fwd.split(',')[0].trim()) || req.socket?.remoteAddress || 'unknown';
}

function rateLimited(ip) {
  const now = Date.now();
  if (ipHits.size > 1000) {
    for (const [k, v] of ipHits) if (now - v.start > RATE_WINDOW_MS) ipHits.delete(k);
  }
  const entry = ipHits.get(ip);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    ipHits.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// Origin check: browsers send Origin on every POST. Only accept requests
// coming from this deployment's own host, or from CHAT_ALLOWED_ORIGINS
// (comma-separated hostnames) when set.
function allowedOrigin(req) {
  const source = req.headers.origin || req.headers.referer;
  if (!source) return null;
  let url;
  try { url = new URL(source); } catch { return null; }
  const allowlist = (process.env.CHAT_ALLOWED_ORIGINS || '')
    .split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowlist.length ? allowlist.includes(url.host) : url.host === req.headers.host;
  return ok ? url.origin : null;
}

const MAX_MESSAGES = 30;
const MAX_MESSAGE_CHARS = 4000;

module.exports = async (req, res) => {
  // CORS restrito: só o próprio domínio (ou allowlist via env) — nunca "*"
  const origin = allowedOrigin(req);
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!origin) {
    return res.status(403).json({ error: 'Origem não autorizada.' });
  }

  if (rateLimited(clientIp(req))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Muitas requisições. Aguarde um minuto.' });
  }

  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Campo "messages" é obrigatório.' });
  }
  if (messages.length > MAX_MESSAGES) {
    return res.status(400).json({ error: 'Histórico muito longo.' });
  }
  const safeMessages = [];
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return res.status(400).json({ error: 'Formato de mensagem inválido.' });
    }
    if (m.content.length > MAX_MESSAGE_CHARS) {
      return res.status(400).json({ error: 'Mensagem muito longa.' });
    }
    safeMessages.push({ role: m.role, content: m.content });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API key não configurada no servidor.' });
  }

  try {
    const client = new Anthropic({ apiKey });

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: safeMessages,
    });

    return res.status(200).json(response);
  } catch (err) {
    console.error('[chat.js] Anthropic error:', err.message);
    return res.status(500).json({ error: err.message || 'Erro interno.' });
  }
};
