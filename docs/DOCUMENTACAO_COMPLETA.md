# Documentação Técnica Completa — VetCare

> **Última atualização:** 23 de dezembro de 2026  
> **Tipo:** Plataforma SaaS B2B para gestão de clínicas veterinárias  
> **Arquitetura:** Monorepo (`npm workspaces`) com TypeScript estrito, Express 5 (MVC + RESTful) e Next.js 15 (App Router)

---

## 1. Visão Geral

O **VetCare** é uma plataforma SaaS voltada a clínicas veterinárias independentes, consultórios solo e equipes de atendimento animal. Reúne em uma única aplicação:

- **Agenda clínica** em visualizações de **Cards** e **Grade** (dia, semana e mês), com detecção de conflitos de horário, triagem de emergência e validação de feriados nacionais via BrasilAPI.
- **Gestão operacional**: tutores, pets (com upload de foto), serviços clínicos, veterinários (CRMV), atendentes e recursos físicos da clínica.
- **Auditoria e relatórios**: trilha de auditoria operacional e exportação de dados em **XML**, **CSV** e **XLSX**.
- **Cobrança e planos SaaS**: controle centralizado de limites e recursos (`FREE`, `BASIC`, `PLUS`, `PREMIUM`) integrado ao **Mercado Pago** (Checkout Pro + webhook HMAC-SHA256).
- **Presença digital e SEO**: landing page institucional, páginas públicas de produto, blog técnico, diretório público de clínicas (`/[state]/[city]/[clinicSlug]`), `sitemap.xml`, `robots.txt`, `llms.txt` e JSON-LD.
- **Conformidade LGPD**: páginas de Privacidade, Termos de Uso e Cookies, banner de consentimento e carregamento condicional de Google Analytics 4.

---

## 2. Arquitetura do Monorepo

| Workspace | Pacote | Responsabilidade |
| :--- | :--- | :--- |
| `backend/` | `@vetcare/api` | API RESTful MVC em Node.js + Express 5 + TypeScript (`tsup` ESM) |
| `frontend/` | `@vetcare/web` | Interface web e site público em Next.js 15 (App Router) + React 19 + Tailwind CSS |
| `packages/shared/` | `@vetcare/shared` | Tipos de domínio, tenancy, validações, datas, estilos e geração XML compartilhados |
| `packages/ui/` | `@vetcare/ui` | Design tokens e utilitários visuais compartilhados |

### Fluxo de comunicação

```text
Navegador (Next.js / React 19)
   │  fetch('/api/*')
   ▼
Next.js Rewrites (API_BASE_URL)
   │
   ▼
Express 5 (@vetcare/api)
   ├─ securityHeadersMiddleware
   ├─ corsMiddleware
   ├─ compressão Gzip assíncrona (preservando Vary)
   ├─ rate-limiter (PostgreSQL atômico + fallback local)
   ├─ routes → controllers → services → repositories
   └─ errorHandler centralizado
   │
   ├── PostgreSQL (Supabase) + Outbox Worker
   ├── Supabase Storage (bucket pet-fotos)
   ├── Mercado Pago REST API (Checkout Pro + HMAC)
   ├── BrasilAPI (feriados nacionais com cache)
   └── Adaptador externo de e-mail / webhooks (opcional)
```

---

## 3. Stack Tecnológica

- **Runtime e Linguagem:** Node.js `>= 22.18.0` (Docker local com `node:20-alpine`, Render com `NODE_VERSION=24.16.0`), TypeScript `5.7.2`
- **Backend:** Express `5.1.0`, `pg`, `@supabase/supabase-js`, `multer`, `dotenv`, `tsup`
- **Frontend:** Next.js `15.5`, React `19`, Tailwind CSS, `next/font/google` (`Inter` e `Manrope`), `@phosphor-icons/react`, `exceljs`
- **Qualidade e Testes:** Vitest `2.1.8`, Playwright `1.49.1`, ESLint `10.14`, Prettier `3.4.2`, Turborepo `2.3.3`
- **Infraestrutura recomendada (baixo custo):** Render (API), Vercel (Frontend) e Supabase (PostgreSQL + Storage)

---

## 4. Estrutura de Diretórios

```text
VetCare/
├── backend/
│   ├── certs/                        # Certificado CA SSL para PostgreSQL
│   ├── dist/                         # Saída limpa de build (script clean antes do tsup)
│   └── src/
│       ├── app.ts                    # Instância Express, gzip, segurança, CORS e rotas
│       ├── server.ts                 # Bootstrap HTTP e inicialização de workers
│       ├── config/                   # env.ts e auth.config.ts
│       ├── controllers/              # 18 controladores REST (incluindo lead.controller.ts)
│       ├── database/                 # db.ts (bootstrap idempotente) e schema.sql
│       ├── docs/                     # openapi.ts (OpenAPI 3.0.3)
│       ├── middleware/               # auth, cors, security-headers, rate-limiter, upload, error
│       ├── models/                   # in-memory.store.ts e exports
│       ├── repositories/             # Acesso a dados PostgreSQL e in-memory
│       ├── routes/                   # Roteadores RESTful registrados em routes/index.ts
│       ├── seeds/                    # Dados iniciais
│       ├── services/                 # Regras de negócio (auth, scheduling, billing, lead, outbox...)
│       ├── types/                    # Tipagens locais do backend
│       └── utils/                    # Utilitários auxiliares
├── frontend/
│   ├── next.config.mjs               # Headers de segurança, imagens AVIF/WebP e rewrites /api/*
│   ├── tailwind.config.mjs           # Tokens semânticos e fontes via CSS vars
│   ├── public/
│   │   ├── favicon.png
│   │   ├── llms.txt                  # Resumo público para motores de busca/IA
│   │   └── images/                   # Ativos estáticos otimizados
│   └── src/
│       ├── app/
│       │   ├── layout.tsx            # RootLayout, next/font/google, CookieConsent, AnalyticsLoader
│       │   ├── not-found.tsx         # Página 404 com id="main-content"
│       │   ├── robots.ts             # Bloqueia /app, /login e /api/
│       │   ├── sitemap.ts            # Sitemap dinâmico (estáticas + blog + clínicas públicas)
│       │   ├── page.tsx              # Landing page principal
│       │   ├── plataforma/           # Página institucional da plataforma
│       │   ├── funcionalidades/      # Detalhamento dos módulos reais
│       │   ├── planos/               # Comparativo Free, Básico, Plus e Premium
│       │   ├── duvidas/              # FAQ e segurança
│       │   ├── blog/                 # Índice e artigos (/blog/[slug])
│       │   ├── privacidade/          # Política de Privacidade (LGPD)
│       │   ├── termos/               # Termos de Uso e Serviço
│       │   ├── cookies/              # Política de Cookies e inventário de storage
│       │   ├── [state]/[city]/       # Listagem e perfil público de clínicas
│       │   ├── login/                # layout.tsx (noindex), login e recuperação de senha
│       │   └── app/                  # layout.tsx (noindex) e dashboard autenticado
│       ├── components/
│       │   ├── dashboard/            # Cards, Grade, FilterToolbar, KPIStatsOverview
│       │   ├── layout/               # Header, Sidebar
│       │   ├── modals/               # Agendamento, Pet, Tutor, Veterinário, Perfil, Serviço...
│       │   ├── tabs/                 # Dashboard, Clientes, Serviços, Relatórios, Auditoria, Planos...
│       │   ├── ui/                   # ConfirmDialog, Toast, VetCareLogo
│       │   └── website/              # SiteHeader, SiteFooter, DemoRequestForm, CookieConsent, AnalyticsLoader
│       ├── context/                  # AuthContext e estado global
│       ├── lib/                      # seo.ts, public-clinics.ts, blog-posts.ts
│       ├── repositories/             # Preferências e persistência local
│       ├── services/                 # auth.service.ts e clientes da API
│       └── utils/                    # Máscaras e helpers
├── packages/
│   ├── shared/                       # Modelos, tenancy, validações, datas e XML
│   └── ui/                           # Tokens e componentes visuais
├── tests/
│   ├── unit/                         # api, auth, holiday, scheduling, vetcare-crud, repo
│   ├── integration/                  # auth-http, rbac-auth
│   └── e2e/                          # Estrutura Playwright
└── docs/                             # Documentação arquitetural e operacional
```

---

## 5. Banco de Dados (PostgreSQL / Supabase)

O arquivo `backend/src/database/schema.sql` define o modelo relacional base, e o bootstrap em `backend/src/database/db.ts` cria e atualiza de forma idempotente as tabelas complementares de SaaS, billing, outbox e segurança:

### Tabelas principais
- **`cliente`**: tutores (`nome`, `cpf` único, `telefone`, `whatsapp`, `email`, `endereco`).
- **`pet`**: animais vinculados a `cliente(id)` (`ON DELETE CASCADE`), com `especie`, `raca`, `sexo`, `data_nascimento`, `peso`, `foto_url`, `alergias_medicamentos`, `observacoes`.
- **`veterinario`**: profissionais com `crmv` e `email` únicos.
- **`atendente`**: equipe operacional (`nome`, `email` único, `telefone`, foto de perfil em extensão).
- **`atendimento`**: agendamentos ligando `pet`, `veterinario` e `atendente` (`ON DELETE RESTRICT`), com `tipo_servico`, `data_hora`, `status`, `observacoes`.
- **`users`**: identidade global com `role` (`user_role_enum`: `ADMIN`, `VET`, `RECEPTIONIST`, `CLIENT`), `password_hash`, `is_active`, `last_login_at` e `email` sempre em minúsculas (`CHECK`).
- **`token_blacklist`**: revogação persistente de sessões JWT (`jti`, `user_id`, `revoked_at`, `expires_at`).
- **`feriado_nacional`**: cache persistente dos feriados retornados pela BrasilAPI.

### Tabelas SaaS, billing e assincronia (criadas via `db.ts`)
- **Multi-tenancy:** `clinics`, `clinic_memberships`, `clinic_subscriptions`.
- **Cobrança:** `billing_transactions` (com índice único `idx_billing_tx_provider_payment` para idempotência).
- **Segurança e entrega confiável:** `api_rate_limits`, `outbox_events`, `contact_verifications`, assinaturas de webhook e coluna `users.email_verified`.

---

## 6. Catálogo de Endpoints REST (`/api`)

| Grupo | Endpoints principais | Autenticação / Papel |
| :--- | :--- | :--- |
| **Saúde & Docs** | `GET /health`, `GET /docs`, `GET /docs/openapi.json` | Público (docs desabilitada em produção salvo `ENABLE_API_DOCS=true`) |
| **Públicos** | `GET /holidays/*`, `GET /public/clinics/*`, `POST /public/leads` | Público (`POST /public/leads` com rate limit de 5 req / 15 min por IP) |
| **Autenticação** | `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/verify-email/resend`, `POST /auth/login`, `POST /auth/logout` | Público com `authRateLimiter` (logout exige Bearer JWT) |
| **Perfil próprio** | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/password`, `DELETE /users/me`, `GET/PATCH /users/me/foto` | Bearer JWT |
| **Clínica & Planos** | `/clinics/*`, `/subscription/*` | Bearer JWT |
| **Billing (Mercado Pago)** | `GET /billing/plans` (público), `POST /billing/checkout`, `GET /billing/transactions`, `POST /billing/webhooks/mercadopago` | `ADMIN` (checkout/transações) · HMAC-SHA256 (webhook) |
| **Domínio Clínico** | `/clientes/*`, `/pets/*` (incl. `POST /pets/:id/foto`), `/veterinarios/*`, `/services/*`, `/atendimento/*`, `/clinic-resources/*` | Bearer JWT |
| **Agendamentos & Relatórios** | `GET/POST/PUT/PATCH/DELETE /appointments/*`, `stats/kpi`, `check-conflict`, `triage`, `export/xml`, `export/csv`, `export/xlsx` | Bearer JWT (`POST` com rate limit) |
| **Administração** | `/atendentes/*`, `GET /audit-logs` | Bearer JWT + `ADMIN` |
| **Integrações** | `GET/POST/DELETE /webhooks/*`, `/notifications/*` | Bearer JWT (criação com rate limit) |

---

## 7. Segurança da Informação

### Controles implementados no backend
- **Headers HTTP dedicados** (`backend/src/middleware/security-headers.middleware.ts`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 0`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Resource-Policy: cross-origin`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` (preservando Swagger HTML) e `HSTS` em produção.
- **CORS estrito** (`backend/src/middleware/cors.middleware.ts`): lista explícita `CORS_ALLOWED_ORIGINS` e uso de `res.append('Vary', 'Origin')` preservado também pela compressão Gzip (`res.append('Vary', 'Accept-Encoding')`).
- **Autenticação & RBAC** (`backend/src/middleware/auth.middleware.ts`): validação de JWT, checagem persistente de revogação (`jti`), consulta ao usuário no banco (com cache curto de 10s fora de testes) e autorização *fail-closed* por papel.
- **Validação de segredo:** `env.ts` exige `JWT_SECRET` com pelo menos **32 caracteres** em produção.
- **Upload seguro:** `upload.middleware.ts` valida MIME permitido, limite de 5 MB e assinatura binária (*magic bytes*) para JPEG, PNG, GIF e WebP.
- **Webhooks e pagamentos:** HMAC-SHA256 com `crypto.timingSafeEqual`, reconsulta obrigatória do pagamento na API do Mercado Pago, verificação de valor e idempotência dupla.
- **Rate limiting:** janelas atômicas compartilhadas via PostgreSQL (`api_rate_limits`) com fallback local em memória (`auth`, `appointments`, `webhooks`, `public_leads`).
- **Logs sem PII:** `lead.service.ts` registra apenas metadados operacionais (ID, canal, porte, domínio do e-mail e hash parcial do IP).

### Controles implementados no frontend
- `frontend/next.config.mjs`: `poweredByHeader: false`, `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection: 0`, `Referrer-Policy`, `Permissions-Policy` e `HSTS` em produção.
- Rotas privadas (`/app` e `/login`) marcadas com `robots: { index: false, follow: false }`.

---

## 8. Planos, Limites e Cobrança

Fonte única de limites e recursos: `backend/src/services/entitlement.service.ts`.  
Fonte única de preços mensais (`PLAN_PRICING_BRL`): `backend/src/services/mercadopago.service.ts`.

| Plano | Preço inicial | Tutores | Pets por tutor | Agendamentos/mês | Veterinários |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Free** | R$ 0,00/mês | 30 | 3 | 60 | 1 |
| **Básico** | R$ 29,90/mês | 150 | 5 | 250 | 3 |
| **Plus** | R$ 59,90/mês | Escalável | Escalável | Escalável | Escalável |
| **Premium** | R$ 129,90/mês | Escalável | Escalável | Escalável | Escalável |

---

## 9. SEO Técnico, Acessibilidade e LGPD

### SEO
- `robots.ts` bloqueando `/app`, `/login` e `/api/`.
- `sitemap.ts` dinâmico incluindo páginas institucionais, páginas legais (`/privacidade`, `/termos`, `/cookies`), posts do blog e clínicas públicas.
- `public/llms.txt` documentando a estrutura pública para mecanismos de busca e assistentes de IA.
- Dados estruturados JSON-LD via `frontend/src/lib/seo.ts` (`Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`, `Article`).
- Metadados Open Graph e Twitter Card configurados no `layout.tsx`.

### Acessibilidade (WCAG 2.2 AA)
- Skip-link funcional para `#main-content` (incluindo página `not-found.tsx`).
- `CookieConsent` com `role="region"`, `aria-label`, alvos clicáveis >= `40px` e foco visível.
- `DemoRequestForm` com `aria-invalid`, `aria-describedby`, `role="alert"`, `role="status"` e estados `disabled` durante envio.
- Correção da classe de ícone `ph-calendar` em `FilterToolbar.tsx`.

### LGPD (Lei nº 13.709/2018)
- Páginas públicas: `/privacidade`, `/termos` e `/cookies`.
- Links legais no `SiteFooter.tsx` e no `DemoRequestForm.tsx`.
- Carregamento condicional do Google Analytics 4 (`AnalyticsLoader.tsx`) somente após consentimento explícito em `CookieConsent.tsx`.
- *Atenção:* as minutas de `/privacidade` e `/termos` exigem revisão jurídica especializada antes da operação comercial definitiva (inserção de razão social, CNPJ, foro e contato oficial do DPO).

---

## 10. Variáveis de Ambiente Principais

Consulte `.env.example` e `docs/DEPLOY.md` para detalhes completos:

- **Backend:** `NODE_ENV`, `PORT`, `DATABASE_URL`, `DATABASE_SSL_CA`, `JWT_SECRET` (≥ 32 chars), `JWT_EXPIRES_IN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET_PET_FOTOS`, `CORS_ALLOWED_ORIGINS`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`, `MERCADOPAGO_SANDBOX`, `MERCADOPAGO_NOTIFICATION_URL`, `BILLING_SUCCESS_URL`, `BILLING_PENDING_URL`, `BILLING_FAILURE_URL`, `EMAIL_DELIVERY_URL`, `EMAIL_DELIVERY_TOKEN`, `WEBHOOK_ENCRYPTION_KEY`, `ENABLE_API_DOCS`.
- **Frontend:** `API_BASE_URL` (necessária antes do build para `rewrites`), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.

---

## 11. Comandos de Desenvolvimento, Build e Validação

```bash
# Instalação
npm install

# Desenvolvimento (API :4000 + Web :3000)
npm run dev

# Validações
npm run typecheck    # Todos os 4 workspaces
npm run lint         # ESLint (ignora .github, .turbo, dist, .next)
npm test             # Vitest (unit + integration)

# Build (backend executa clean antes do tsup)
npm run build --workspace=@vetcare/shared
npm run build --workspace=@vetcare/api
npm run build --workspace=@vetcare/web
```

---

## 12. Dívidas Técnicas e Roadmap Recomendado

1. **Multi-tenancy estrito por `clinic_id`:** migrar completamente tabelas de domínio legadas e consultas de repositório que ainda filtram apenas por `userId` (conforme `docs/SAAS-FOUNDATION.md`).
2. **Ícones 100% locais:** migrar usos restantes de `ph-*` e `material-symbols-outlined` para `@phosphor-icons/react` e remover a tag `<script src="https://unpkg.com/@phosphor-icons/web">` e o `<link>` de `Material Symbols Outlined` do `layout.tsx`.
3. **Sessão com cookies `HttpOnly`:** avaliar migração do JWT em `localStorage` para cookies `HttpOnly; Secure; SameSite` quando frontend e API operarem sob o mesmo domínio raiz.
4. **Atualização do OpenAPI (`backend/src/docs/openapi.ts`):** expandir a especificação para incluir endpoints recentes (`/billing/*`, `/public/leads`, `/public/clinics/*`, `/webhooks/*`).
5. **Testes E2E e acessibilidade automatizada:** adicionar suíte Playwright cobrindo login, agendamento, consentimento LGPD e formulário de demonstração.
6. **Validação jurídica e Google Search Console:** preencher dados societários/DPO nas páginas legais, definir `NEXT_PUBLIC_SITE_URL` e `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` em produção e submeter `/sitemap.xml`.
