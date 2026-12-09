# Guia de Implantação — VetCare (Vercel + Render + Supabase)

Este guia descreve as configurações exatas para publicar o monorepo **VetCare** em produção utilizando:
- **Frontend (`@vetcare/web`)**: Vercel (Next.js 15)
- **Backend (`@vetcare/api`)**: Render (Node.js + Express)
- **Banco de Dados e Storage**: Supabase (já configurado)

---

## 1. Backend no Render

O arquivo [`render.yaml`](../render.yaml) na raiz já define o serviço Web para o backend.

### Configurações manuais no painel do Render (caso crie sem Blueprint)
- **Service Type**: Web Service
- **Runtime**: Node (versão `20.11.1` definida em `.nvmrc`)
- **Root Directory**: *(deixe em branco / raiz do repositório, pois é um monorepo com `@vetcare/shared`)*
- **Build Command**: `npm ci && npm run build --workspace=@vetcare/shared --workspace=@vetcare/api`
- **Start Command**: `npm run start --workspace=@vetcare/api`
- **Health Check Path**: `/api/health`

### Variáveis de Ambiente no Render
| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `NODE_ENV` | Sim | `production` |
| `DATABASE_URL` | Sim | String de conexão PostgreSQL do Supabase |
| `DATABASE_SSL_CA` | Opcional | Conteúdo PEM do certificado raiz do Supabase (com `\n`). Se omitido, o backend usa TLS sem verificação estrita de CA. |
| `JWT_SECRET` | Sim | Chave secreta forte (mínimo 32 caracteres aleatórios) |
| `JWT_EXPIRES_IN` | Não | Padrão: `2h` |
| `SUPABASE_URL` | Sim | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave `service_role` do Supabase (somente backend) |
| `SUPABASE_BUCKET_PET_FOTOS` | Não | Padrão: `pet-fotos` |
| `CORS_ALLOWED_ORIGINS` | Sim | URL do frontend na Vercel (ex.: `https://seu-app.vercel.app`, separadas por vírgula se houver mais de uma) |

> **Importante**: **Não** defina `API_PORT` no Render. O Render injeta `PORT` automaticamente.

---

## 2. Frontend na Vercel

O arquivo [`frontend/vercel.json`](../frontend/vercel.json) já configura o build do monorepo para o pacote `@vetcare/web`.

### Configurações no painel da Vercel
- **Framework Preset**: `Next.js`
- **Root Directory**: `frontend`
- **Build Command**: `cd .. && npm run build --workspace=@vetcare/shared --workspace=@vetcare/ui --workspace=@vetcare/web` *(já definido em `frontend/vercel.json`)*
- **Output Directory**: `.next` *(padrão do Next.js)*

### Variáveis de Ambiente na Vercel
| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | Não | `VetCare` |
| `API_BASE_URL` | **Sim** | URL pública do backend no Render (ex.: `https://vetcare-api.onrender.com`, sem `/api` no final). Necessária **antes do build** para o `rewrites()` do `next.config.mjs`. |

> **Nota**: Como o frontend faz chamadas relativas para `/api/*` e o `next.config.mjs` encaminha para `API_BASE_URL`, nenhuma chave do Supabase ou segredo precisa ser exposto no navegador.

---

## 3. Ordem recomendada de publicação

1. Faça commit e push das alterações para o GitHub.
2. Crie o **Web Service** no **Render** conectado ao repositório e cadastre as variáveis de ambiente (coloque inicialmente `CORS_ALLOWED_ORIGINS` se já souber o domínio, ou atualize após criar a Vercel).
3. Aguarde o Render ficar **Live** e valide `https://<seu-backend>.onrender.com/api/health`.
4. Crie o projeto na **Vercel** com Root Directory `frontend`, cadastre `API_BASE_URL` com a URL do Render e faça o deploy.
5. Atualize `CORS_ALLOWED_ORIGINS` no Render com a URL final da Vercel (ex.: `https://seu-projeto.vercel.app`).
