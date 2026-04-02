# SA Lonas — Demo Consultor Inteligente

Landing page com agente de vendas IA. A API key fica **exclusivamente no servidor** — nunca exposta no frontend.

## Arquitetura

```
Browser → /api/chat (Vercel Serverless) → Anthropic API
```

O frontend não tem nenhuma chave. Tudo passa pela função serverless que lê `process.env.ANTHROPIC_API_KEY`.

---

## 🚀 Deploy completo (5 minutos)

### Passo 1 — Subir para o GitHub

```bash
# Na pasta do projeto:
git init
git add .
git commit -m "feat: SA Lonas — consultor inteligente"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/salonas-demo.git
git push -u origin main
```

> ✅ Sem erros de secret — a chave não está no código.

---

### Passo 2 — Criar projeto na Vercel

1. Acesse [vercel.com](https://vercel.com) → **Add New Project**
2. Importe o repositório `salonas-demo`
3. **Não clique em Deploy ainda**

---

### Passo 3 — Adicionar a variável de ambiente

Na tela de configuração do projeto na Vercel:

1. Clique em **Environment Variables**
2. Adicione:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** `sk-ant-api03-SUA_CHAVE_AQUI`
   - **Environment:** Production, Preview, Development ✓
3. Clique em **Add**

---

### Passo 4 — Deploy

Clique em **Deploy**. Em ~30 segundos o site estará online.

---

## 🔄 Atualizar depois do deploy

```bash
git add .
git commit -m "fix: ajuste no bot"
git push
```

A Vercel faz redeploy automático a cada push no `main`.

---

## 📁 Estrutura do projeto

```
salonas-demo/
├── api/
│   └── chat.js          ← Serverless function (API key aqui via env)
├── public/
│   └── index.html       ← Landing page + chatbot (zero secrets)
├── .env.example         ← Template das variáveis (seguro commitar)
├── .env.local           ← Sua chave local (NO .gitignore — nunca commita)
├── .gitignore
├── package.json
├── vercel.json
└── README.md
```

---

## 🧪 Testar localmente

```bash
npm install -g vercel
vercel dev
```

Cria o `.env.local` com sua chave:
```
ANTHROPIC_API_KEY=sk-ant-api03-sua-chave-aqui
```

Acesse `http://localhost:3000`

---

## 🔑 Trocar a chave depois

No painel da Vercel → projeto → **Settings** → **Environment Variables** → edite `ANTHROPIC_API_KEY` → **Redeploy**.

---

## 📞 Contatos SA Lonas

- Goiânia: (62) 3999-6373
- Taguatinga/DF: (61) 3773-9660
- Instagram: @salonas15
