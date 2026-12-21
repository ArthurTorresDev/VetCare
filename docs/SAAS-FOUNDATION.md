# Fundação SaaS multi-tenant

## Etapa 1 entregue nesta iteração

- `users` continua sendo a identidade global. Papéis globais existentes são mantidos durante a migração; permissões em clínica passam a ser representadas por `clinic_memberships`.
- Uma clínica pode ter vários usuários e uma identidade pode ter vínculos com várias clínicas. O par `(clinic_id, user_id)` é único.
- `clinic_subscriptions` guarda plano e estado por clínica. Clínica nova começa no plano gratuito.
- `EntitlementService` é a fonte única de limites e funcionalidades. Os serviços de aplicação consultam `checkFeature` e `checkQuota`, sem espalhar regras de plano.
- Tipos compartilhados estabelecem os contratos usados por API e frontend.

## Persistência e rollout

O bootstrap da API (`backend/src/database/db.ts`) cria e atualiza de forma idempotente as tabelas `clinics`, `clinic_memberships` e `clinic_subscriptions` ao iniciar a conexão com o PostgreSQL, sem exigir aplicação manual de arquivos de migração.

## Próximo corte necessário para ativar tenants

O legado ainda filtra registros por `userId` e os papéis atuais estão em `users.role`. Antes de atender clínicas distintas, as tabelas de domínio precisam receber `clinic_id`, dados legados precisam ser associados a uma clínica, e cada repositório/controlador deve exigir o `clinic_id` de uma associação ativa. O middleware de autorização por associação e a criação transacional da clínica serão conectados no próximo corte, pois ativá-los sem essa migração deixaria caminhos legados sem contexto de tenant.

O plano gratuito definido agora permite 30 tutores, 3 pets por tutor, 60 agendamentos por mês e 1 veterinário (sem taxa por mensagem no WhatsApp via links `wa.me`). Os valores comerciais e limites de todos os planos (`FREE`, `BASIC`, `PLUS`, `PREMIUM`) têm fonte única de verdade em `backend/src/services/entitlement.service.ts`.
