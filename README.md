# 🐾 VetCare

![VetCare Banner](./docs/Banner.png)

Sistema de gestão veterinária e agendamento clínico, desenvolvido para facilitar a administração de clínicas, o cadastro de tutores e pets e o gerenciamento de consultas e procedimentos.

## ✨ Funcionalidades

- 📅 Agendamento e gerenciamento de consultas com detecção informativa de sobreposição de horários e integração com Brasil API (feriados).
- 🐶 Cadastro e gerenciamento completo de tutores e animais com upload de fotos no Supabase Storage (`pet-fotos`).
- 🩺 Catálogo de serviços e procedimentos veterinários com validação estrita de payload.
- 🧑‍⚕️ Cadastro e gestão de veterinários com validação de CRMV e e-mail.
- 👤 Gestão completa de perfil de usuário com atualização, troca de senha e exclusão segura da conta.
- 📋 Auditoria operacional e exportação de registros em XML.
- 🔔 Outbox transacional para notificações e webhooks com entrega idempotente, limites de requisição compartilhados e confirmação de e-mail em produção.
- 📄 Resumo de consulta formatado para copiar para prontuários externos.

## 🏗️ Arquitetura

O projeto utiliza uma arquitetura **Monorepo**, organizada em aplicações e pacotes compartilhados via npm Workspaces:

- **`backend` (`@vetcare/api`)** — Backend MVC em Express 5 e TypeScript, com suporte a PostgreSQL, Supabase e in-memory store.
- **`frontend` (`@vetcare/web`)** — Frontend desenvolvido com Next.js 15 e React 19.
- **`packages/shared` (`@vetcare/shared`)** — Tipagens, entidades, validações e utilitários compartilhados entre frontend e backend.
- **`packages/ui` (`@vetcare/ui`)** — Design tokens, componentes e configurações visuais.

**Tecnologias:** Node.js, TypeScript, Next.js, React, Supabase, PostgreSQL, Tailwind CSS, Turborepo, npm Workspaces e Vitest.

## 🚀 Como executar

### Pré-requisitos

- Node.js >= 18
- npm >= 9

### Instalação

```bash
npm install
```

### Ordem e Comandos de Build dos Pacotes

Para compilar o projeto de forma consistente, a ordem recomendada respeita as dependências internas:

1. **Compilação do pacote compartilhado `@vetcare/shared` (obrigatório antes das aplicações):**
```bash
npm run build --workspace=@vetcare/shared
```
*(Gera os bundles ESM e declarações de tipos TypeScript `.d.ts` em `packages/shared/dist`)*

2. **Compilação do Backend (`@vetcare/api`):**
```bash
npm run build --workspace=@vetcare/api
```

3. **Compilação do Frontend (`@vetcare/web`):**
```bash
npm run build --workspace=@vetcare/web
```

4. **Compilação Geral de Todo o Monorepo:**
```bash
npm run build
```

### Desenvolvimento

```bash
npm run dev
```

Após iniciar:

- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:4000
- **Healthcheck:** http://localhost:4000/api/health

O frontend acessa a API pelo caminho `/api` na mesma origem, e o Next.js encaminha as requisições para `API_BASE_URL`. Em desenvolvimento, o padrão é `http://localhost:4000`. Em produção, configure `API_BASE_URL` no servidor do frontend com o endereço acessível do backend; não use `localhost` quando frontend e API estiverem em máquinas ou contêineres diferentes.

O cadastro público cria somente contas de clientes. Contas internas devem ser provisionadas com o perfil adequado; operações administrativas, como auditoria e gestão da equipe, são protegidas por autorização no backend.

## 🧪 Testes e validação

```bash
npm test
npm run typecheck
npm run build
```

## 📚 Documentação

Consulte a documentação técnica para conhecer a arquitetura, os diagramas e as decisões de engenharia do projeto:

- [📘 Documentação Técnica Completa](./docs/DOCUMENTACAO_COMPLETA.md)
- [📖 Documentação de Arquitetura](./docs/ARCHITECTURE.md)
- [Etapa 2 — triagem e agendamento clínico](./docs/PHASE-2-CLINICAL-SCHEDULING.md)
- [Etapa 3 — páginas públicas e SEO](./docs/PHASE-3-PUBLIC-SEO.md)
- [Etapa 4 — automações, interoperabilidade e segurança](./docs/PHASE-4-ASYNC-SECURITY.md)
- [Guia de Deploy (Render + Vercel + Supabase)](./docs/DEPLOY.md)
- [Integração Mercado Pago](./docs/MERCADO_PAGO_BILLING.md)
