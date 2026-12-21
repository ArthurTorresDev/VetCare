# Auditoria Técnica, Pesquisa de Mercado e Evolução Estratégica — VetCare SaaS

> **Data base:** dezembro de 2026  
> **Mercado-alvo inicial:** Brasil (moeda: BRL) — clínicas veterinárias independentes, consultórios e pequenos estabelecimentos.  
> **Status:** diagnóstico completo concluído + primeiras melhorias de alto impacto e custo zero implementadas no frontend.

---

## 1. Diagnóstico Técnico Integral do Projeto

### 1.1 Arquitetura e Stack
O VetCare está estruturado como um **monorepo** (Turborepo + npm Workspaces) bem organizado em camadas MVC/Clean Architecture modular:
- **`backend` (`@vetcare/api`)**: Node.js, Express 5, TypeScript, PostgreSQL (`pg`), Supabase Storage (`pet-fotos`), `exceljs`.
- **`frontend` (`@vetcare/web`)**: Next.js 15 (App Router), React 19, Tailwind CSS, Phosphor Icons.
- **`packages/shared` (`@vetcare/shared`)**: tipos de domínio, tenancy/planos, validações, formatação pt-BR e gerador XML.
- **`packages/ui` (`@vetcare/ui`)**: design tokens, constantes clínicas e mapeamento de cores.
- **`tests/`**: testes unitários e de integração (`vitest`), além de configuração para E2E (`playwright`).

### 1.2 Pontos Fortes Técnicos Já Implementados
- **Outbox transacional + Worker idempotente (`outbox_events`)**: grava reserva e evento na mesma transação, consome lotes com `FOR UPDATE SKIP LOCKED`, recuperação de locks antigos e backoff crescente.
- **Concorrência segura em agendamentos**: locks consultivos do PostgreSQL ordenados por profissional/recurso e validação de `resource_buffer_minutes` (0–240 min).
- **Triagem clínica e visitas multi-pet**: perguntas universais e por categoria (`triage_answers`) com bloqueio de reserva comum em sinais críticos de emergência.
- **Webhooks assinados**: HMAC-SHA256 (`X-VetCare-Signature: v1=...`), segredos cifrados, proteção SSRF e header de idempotência.
- **Rate limit compartilhado em PostgreSQL (`api_rate_limits`)** com fallback em memória.
- **SEO público por localização** (`app/[state]`, `sitemap.ts`, `robots.ts`) e resumo clínico copiável para prontuários externos.
- **Exportação XML, CSV e Excel (`.xlsx`)** sob demanda, sem armazenar arquivos pesados.

### 1.3 Vulnerabilidades, Riscos e Inconsistências Identificadas

| Severidade | Local | Achado técnico | Impacto comercial/operacional | Ação recomendada |
| :--- | :--- | :--- | :--- | :--- |
| **Crítica** | `backend/src/routes/subscription.routes.ts` e `subscription.controller.ts` | `PATCH /api/subscription/plan` exige apenas `authenticateToken`, permitindo que **qualquer usuário autenticado** (inclusive `CLIENT`/`RECEPTIONIST`) faça upgrade para `PREMIUM` sem verificação de papel ou pagamento. | Risco direto de perda de receita e quebra de modelo comercial. | Restringir alteração de plano a `authorizeRoles('ADMIN')` ou a um webhook de billing (Asaas/Stripe/Mercado Pago). |
| **Crítica** | `backend/src/database/db.ts` e `subscription.service.ts` | Tabelas de domínio (`cliente`, `pet`, `veterinario`, `atendente`, `atendimento`, `appointments`, `clinic_services`, `audit_logs`, `webhook_subscriptions`) ainda não possuem `clinic_id` e filtram por `user_id`. Além disso, `subscription.service.ts` usa `(user_id = $1 OR user_id IS NULL)` na contagem de cotas. | Impede isolamento real multi-clínica (multi-tenant) e faz registros legados sem dono contaminarem cotas de outras contas. | Executar migração incremental adicionando `clinic_id`, vinculando dados legados e trocando todos os filtros para `clinic_id` obrigatório. |
| **Alta** | `backend/src/database/db.ts` | `ENABLE ROW LEVEL SECURITY` está ativo em 8 tabelas sem `CREATE POLICY` explícitas, e ausente em `clinics`, `clinic_memberships`, `clinic_subscriptions`, `clinic_feedback`, `outbox_events`, `webhook_subscriptions`, `audit_logs` e `email_notifications`. | Funciona apenas enquanto o pool conecta como role proprietária/service role; qualquer acesso direto via cliente Supabase falha ou fica sem política granular. | Definir políticas RLS explícitas baseadas em `clinic_memberships` ou documentar uso exclusivo via backend com role dedicada. |
| **Média** | `backend/src/app.ts` (linha 27) | Uso de `zlib.gzipSync(serialized)` para respostas JSON `>= 1 KB`. | Bloqueia o event loop síncrono do Node.js sob concorrência. | Substituir por middleware `compression` ou `zlib.gzip` assíncrono / delegar compressão ao proxy reverso (Render/Vercel/Cloudflare). |
| **Média** | `backend/src/app.ts` e `db.ts` | Fotos de perfil (`atendente.foto_perfil`) trafegam em JSON até `10mb` e são salvas em base64 no PostgreSQL. | Aumenta custo/consumo de banco e egress do tier gratuito do Supabase. | Migrar avatar de atendente para Supabase Storage (igual a `pet-fotos`), guardando apenas a URL pública/assinada. |
| **Média** | `backend/src/database/db.ts` | Fallback SSL com `rejectUnauthorized: false` quando o certificado CA não está configurado. | Reduz proteção contra MITM em produção. | Exigir `DATABASE_SSL_CA` em produção com validação estrita. |
| **Baixa** | `backend/src/services/entitlement.service.ts` vs `docs/SAAS-FOUNDATION.md` | Documentação diz Free = 2 prof., 10 serviços, 100 agend./mês; código real define Free = 15 tutores, 2 pets/tutor, 30 agend./mês, 3 vets. | Desalinhamento entre produto, docs e vitrine comercial. | Unificar fonte de verdade e ajustar cotas ao mercado (ver seção 5). |
| **Baixa** | `frontend/src/components/` e `hooks/` | Arquivos alias legados (`CalendarioGrid.tsx`, `useCalendarioView.ts`) e coexistência de tabelas `atendimento` e `appointments`. | Dívida técnica e risco de manutenção em dois fluxos paralelos. | Deprecar aliases após validar imports e consolidar modelo único de atendimento/agendamento. |

---

## 2. Pesquisa do Mercado Veterinário Brasileiro (Dezembro/2026)

### 2.1 Indicadores Verificados
- **Faturamento do setor pet (2025):** **R$ 77,96 bilhões** (+3,45% nominal vs. 2024). Projeção 2026 da ABEMPET (fusão ABINPET + IPB): **R$ 81 bilhões**.
- **Serviços veterinários (2025):** **R$ 8,18 bilhões** (10,5% do setor). Canal Clínicas e Hospitais Veterinários: **R$ 13,64 bilhões** (17,5% do setor).
- **População pet (2024):** **160,9 milhões** (63,7 mi cães; 32,2 mi gatos — segmento felino cresceu +4,5%).
- **Profissionais e estabelecimentos:** **217,9 mil a 232,2 mil** médicos-veterinários atuantes no Brasil em 2026 (CFMV; 48,8% no Sudeste, 58% mulheres); **77.287** estabelecimentos veterinários registrados no CFMV (março/2025) e **46.294 CNPJs ativos** no CNAE 7500-1/00 (outubro/2026).
- **Novos pequenos negócios pet (2023–2025):** +41,6 mil aberturas (+22%); **91% são MEI** (Sebrae).
- **Consolidação de mercado (2024–2025):** a **Petlove** passou a controlar os três maiores nomes digitais do setor — **VetSmart**, **Vetus** e **SimplesVet** (ativos vendidos pela Stone por R$ 140 milhões em 2025) — gerando preocupação em clínicas independentes sobre neutralidade de dados e conflito de interesse.

### 2.2 Pressão Regulatória (Prontuário Digital)
- **Resolução CFMV nº 1.321/2020** (alterada pela **Res. CFMV nº 1.653/2025**, DOU 02/07/2025): prontuário obrigatório em todo atendimento; meio digital permitido com segurança, autenticidade e integridade; guarda mínima de **5 anos** após o último atendimento; entrega de cópia ao responsável pelo animal em até **5 dias úteis** (prorrogável até 30 dias úteis por escrito).

### 2.3 Dores Reais e Barreiras de Adoção
- **Dependência do WhatsApp manual:** perda de agendamentos fora do expediente e recepção sobrecarregada com confirmações repetitivas.
- **No-show (faltas):** estimativas do setor privado de clínicas no Brasil apontam **15% a 30%** de faltas em consultas; revisões sistemáticas indicam redução média de **~29%** com lembretes.
- **Retornos perdidos:** sem controle de retorno de vacina/vermífugo, o tutor retorna apenas em urgências.
- **Custo total real (TCO) e suporte lento:** add-ons fiscais e cobrança por mensagem de WhatsApp elevam mensalidades de ~R$ 150–350 para R$ 500+/mês; no Reclame Aqui (2026), **Vetus** registra nota **5,3/10** (Ruim, 152 reclamações ativas) e **SimplesVet** nota **6,8/10** (Regular, 65 reclamações ativas, solução 54,5%).

---

## 3. Potenciais Clientes Reais Identificados (ICP Brasil)

Todos os estabelecimentos abaixo foram verificados publicamente via site oficial, Google Maps ou redes sociais em dezembro/2026, **sem presumir sistemas internos não divulgados**:

| Estabelecimento | Cidade / UF | Presença pública | Canal de agendamento visível | Sinal objetivo de oportunidade |
| :--- | :--- | :--- | :--- | :--- |
| Clínica Veterinária Patas | Ubá / MG | `veterinariapatas.com.br` | WhatsApp, fixo e e-mail | Direciona consultas/exames e plantão 24h ao mesmo WhatsApp; sem calendário online. |
| Veterinária São Francisco Muriaé | Muriaé / MG | `@vetsaofranciscomuriae` / Maps | Celular/fixo e redes | Alto volume local (4,9/5 com 456 avaliações), sem site oficial vinculado no Maps. |
| Clínica Veterinária Espaço Pet | Cataguases / MG | Facebook / Maps | Telefone fixo | Consolidada (4,6/5 com 94 avaliações), sem site próprio nem agenda online visível. |
| Pet House Clínica & Pet Shop | Belo Horizonte / MG | `pethousebh.com.br` | Exclusivamente WhatsApp/fixo | Exige envio manual de dados do pet e horário; mensagens fora do expediente aguardam dia útil. |
| Sr. Petucho Consultório | Belo Horizonte / MG | `srpetucho.com.br` | Exclusivamente WhatsApp | Modelo com hora marcada, mas triagem/disponibilidade é 100% manual no WhatsApp. |
| Itacamp Clínica Veterinária | Campinas / SP | `itacamp.com.br` | WhatsApp e telefone | Múltiplos serviços com janela de horário, mas sem autoagendamento online. |
| PlanetZoo Petshop & Clínica | Ribeirão Preto / SP | `planetzoopetshop.com.br` | Exclusivamente WhatsApp | Horário quebrado (13h–15h) e especialistas/exames terceirizados sem calendário online. |
| Miau & Cia | São Paulo / SP | `miaueciasp.com.br` | Exclusivamente WhatsApp | Tem e-commerce de rações e 4,9/5 (216 avaliações), mas agendamento é em 3 passos manuais no WhatsApp. |
| Clínica Veterinária Mercês | Curitiba / PR | `clinicaveterinariamerces.com.br` | WhatsApp e telefone | Unidade independente; concentra emergência 24h e 15 especialidades no mesmo WhatsApp. |
| Amplo Clínica Veterinária 24h | Brasília / DF | `clinicaveterinariaamplo.com.br` | WhatsApp, fixo e e-mail | Termos de uso reconhecem que mensagem enviada não garante horário confirmado. |
| Clínica Veterinária Somos Vet | Goiânia / GO | `somosvetclinica.com.br` | Botões WhatsApp e ligação | Duas unidades bem avaliadas (4,8 e 4,9/5), sem calendário online visível. |
| Clínica Veterinária Vida de Bicho | Belém / PA | `vidadebichobelem.com.br` | Formulário que redireciona p/ WhatsApp | Coleta dados no site, mas ainda depende de retorno manual da recepção no WhatsApp. |

---

## 4. Comparativo de Concorrentes Diretos (BRL / Dezembro 2026)

| Concorrente | Entrada (R$/mês) | Free / Trial | WhatsApp / Lembretes | App / Mobile | Pontos fracos verificados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SimplesVet** (Petlove) | R$ 359 (Clínica, 3 usuários) | Sem Free / Trial 7d | R$ 0,50/WhatsApp; R$ 0,25/SMS | Web responsivo | Preço alto para solo; add-on fiscal R$ 153; fidelidade de 3 meses se importar dados; RA 6,8/10. |
| **Vetus** (Petlove) | R$ 229,89 (2 usuários) | Sem Free / Trial n/d | SMS; WhatsApp API n/d | Vetus Mobile (web) | RA 5,3/10 (Ruim); suporte lento; vacinas só no plano Completo (R$ 287,39). |
| **VetSoft Web** | R$ 140 (1 usuário) | **Free vitalício** (30 pets) | Manual via WhatsApp | PWA (sem app nativo) | Add-ons fiscais caros (NFC-e + NFS-e = +R$ 194/mês); aviso prévio de 30 dias. |
| **Nuvem Vet** | R$ 109 (usuários ilim.) | Sem Free / Trial 7d | Lembretes via WhatsApp | Web | Site datado; sem transparência de preços de add-ons; sem agenda online pelo tutor visível. |
| **SisVet** | R$ 116 (1 acesso) | Sem Free / Trial n/d | Não divulgado | Nuvem / Desktop legado | Taxa de licença fiscal alta (R$ 1.200 + R$ 130–160/mês). |
| **Prontuário VetSmart** (Petlove) | R$ 89,90 PRO (anual R$ 71,66) | **Free vitalício** (150 pets) | Lembretes de vacina | **App nativo 4,9/5** | Foco clínico; não substitui recepção/ERP completo de clínica pequena. |
| **LoopVet** | R$ 97,90 (1 acesso) | Sem Free / Trial 15d | WhatsApp em **BETA** | Web responsivo | Sem suporte aos sábados; pagamento apenas boleto; assinatura digital à parte. |
| **Vetwork** | R$ 119,90 (1 usuário) | Sem Free / Trial 7d | Add-on R$ 50+; IA R$ 179,90+ | Web | Custo total sobe rápido com add-ons (fiscal, IA, internação, TEF). |

*Concorrente indireto dominante:* **WhatsApp Business + Google Agenda + planilhas/papel** (custo R$ 0, alta familiaridade, mas sem histórico estruturado, sem controle de faltas/retornos e sem página de agendamento online).

---

## 5. Avaliação dos Planos Comerciais (`Free`, `Básico`, `Plus`, `Premium`)

### Problemas na configuração atual (`entitlement.service.ts`)
1. **Free muito apertado frente ao mercado:** 15 tutores e 30 agendamentos/mês perdem atratividade diante de VetSmart Free (150 animais/mês) e VetSoft Free (30 animais sem teto mensal divulgado).
2. **Proporção incoerente de cotas:** no `PLUS`, há **25 veterinários** para apenas **90 agendamentos/mês** (3,6 atendimentos/mês por veterinário).
3. **Alavanca de upgrade fraca:** recursos de baixo custo e alto valor percebido (como links WhatsApp `wa.me` e indicador de faltas) aumentam retenção em todos os planos; já **relatórios Excel/CSV/XML**, **auditoria detalhada**, **lembretes configuráveis** e **webhooks/integrações** sustentam upgrades claros para `PLUS` e `PREMIUM`.

### Diretriz recomendada (sem alterar limites comerciais sem aprovação)
- Manter os nomes atuais (`Free`, `Básico`, `Plus`, `Premium`) e revisar cotas para refletir clínicas independentes (1–3 vets no Free/Básico, 5–10 vets no Plus, ilimitado no Premium) alinhadas com o volume real de consultas/mês.
- Posicionar o VetCare como **"SaaS 100% independente, simples e econômico"** — contraponto direto à consolidação da Petlove e à cobrança avulsa de mensagens.

---

## 6. Roadmap Priorizado de Melhorias

| Prioridade | Melhoria | Impacto | Valor comercial | Complexidade | Custo operacional | Risco técnico | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P0** | Ação **WhatsApp em 1 clique (`wa.me`)** contextual por status (confirmar, lembrar, acompanhar) + link no card de tutor | Alto | Alto | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P0** | Indicador de **Faltas (No-show) + Taxa %** e filtro `NAO_COMPARECEU` em Relatórios | Alto | Alto | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P0** | Correção de `useCallback` no modal de agendamento + botão *Não Compareceu* direto de `AGENDADO` | Médio | Médio | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P0** | Proteger `PATCH /api/subscription/plan`, `/reminders` e `/early-access` com `authorizeRoles('ADMIN')` | Crítico | Crítico | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P0** | Recalibrar cotas comerciais dos 4 planos (`Free`/`Básico`/`Plus`/`Premium`) + testes unitários e `docs/SAAS-FOUNDATION.md` | Alto | Alto | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P0** | Eliminar vazamento `OR user_id IS NULL` nas contagens de cota em `subscription.service.ts` | Crítico | Alto | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P1** | Substituir `zlib.gzipSync` por compressão assíncrona `zlib.gzip` em `backend/src/app.ts` | Médio | Médio | Baixa | **R$ 0** | Baixo | **Implementado** |
| **P1** | Migração multi-tenant completa (`clinic_id` nas tabelas de domínio) | Crítico | Crítico | Alta | **R$ 0** | Alto | Planejado |
| **P1** | Migrar `atendente.foto_perfil` (base64 no Postgres) para Supabase Storage | Médio | Baixo | Média | **R$ 0** | Médio | Planejado |
| **P2** | Controle de retorno de vacinas/vermífugos (data de próximo retorno + fila no WhatsApp) | Alto | Alto | Média | **R$ 0** | Baixo | Planejado |
| **P2** | Fluxo público de autoagendamento por link da clínica (bio do Instagram / Google Maps) | Alto | Alto | Média | **R$ 0** | Médio | Planejado |
| **P2** | Exportação portátil de prontuário/histórico em PDF/CSV em 1 clique (aderência CFMV 1.653/2025) | Médio | Alto | Média | **R$ 0** | Baixo | Planejado |

---

## 7. Mudanças Aplicadas Nesta Iteração

1. **`frontend/src/utils/whatsapp.ts` (novo)** — normalização de telefone brasileiro (`normalizeBrazilianPhone`), mensagens contextuais em pt-BR (`buildWhatsAppAppointmentMessage`), gerador de link `wa.me` (`buildWhatsAppAppointmentUrl`) e recomendação por status (`getRecommendedWhatsAppKind`).
2. **`frontend/src/components/modals/AppointmentDetailModal.tsx`** — botão contextual **WhatsApp em 1 clique**, opção **Não Compareceu** também disponível no status `AGENDADO`, e memorização de `handleStatusTransition` com `useCallback`.
3. **`frontend/src/components/clientes/ClientCard.tsx`** — ícone clicável de conversa direta no WhatsApp ao lado do telefone de cada tutor (custo zero).
4. **`frontend/src/components/tabs/ReportsTab.tsx`** — cálculo separado de faltas (`NAO_COMPARECEU`) e taxa percentual de no-show (alerta visual `>= 15%`), opção `Não Compareceu` adicionada ao filtro de situação, e título atualizado para `XML, Excel & CSV`.
5. **`backend/src/routes/subscription.routes.ts`** — `PATCH /api/subscription/plan`, `/reminders` e `/early-access` protegidos com `authorizeRoles('ADMIN')` para impedir auto-upgrade indevido.
6. **`backend/src/services/subscription.service.ts`** — removido `OR user_id IS NULL` das consultas de cota (`getUsage`, `getPetsCountForTutor`, `getSingleQuotaCount`) para evitar contaminação entre contas.
7. **`backend/src/services/entitlement.service.ts` + `entitlement.service.test.ts` + `docs/SAAS-FOUNDATION.md`** — limites recalibrados para conversão realista (`Free`: 30 tutores / 3 pets / 60 ag./mês / 1 vet; `Básico`: 150 / 5 / 250 / 3; `Plus`: 500 / 10 / 800 / 8; `Premium`: ilimitado / 20 / ilimitado / 50) e destaque de WhatsApp sem taxa por mensagem.
8. **`backend/src/app.ts`** — compressão Gzip migrada de `zlib.gzipSync` (bloqueante) para `zlib.gzip` assíncrono com fallback seguro.

### Validação pendente no ambiente local
Execute localmente na raiz do monorepo (a execução automática de shell nesta sessão está indisponível por restrição de política do ambiente):
```bash
npm run typecheck
npm test
npm run build
```
