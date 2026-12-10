# Etapa 4 — automações, interoperabilidade e concorrência

## Entregue

- Alterações de agendamento gravam a reserva e o respectivo evento em `outbox_events` na mesma transação. O worker reclama lotes com `FOR UPDATE SKIP LOCKED`, recupera locks antigos e tenta novamente com atraso crescente.
- Notificações de e-mail e webhooks recebem chaves de idempotência estáveis. Webhooks incluem `X-VetCare-Event`, `X-VetCare-Delivery`, `X-VetCare-Idempotency-Key` e assinatura `X-VetCare-Signature: v1=<HMAC-SHA256 do corpo JSON>`; o consumidor deve deduplicar por `X-VetCare-Delivery`.
- O painel de detalhes do agendamento oferece um resumo clínico formatado para copiar e colar em prontuário externo.
- Limites para autenticação, agendamentos e webhooks usam janelas atômicas compartilhadas em PostgreSQL, com fallback local se a conexão cair.
- Em produção, o cadastro público fica condicionado à confirmação de e-mail por código de uso único, com validade de 15 minutos e até cinco tentativas.
- Alterar ou excluir agendamentos mantém a escrita e a emissão de eventos dentro de transações, com locks e nova verificação dos intervalos para evitar reservas concorrentes.

## Provisionamento de banco e worker

As tabelas e colunas de outbox, webhooks, rate limit compartilhado (`api_rate_limits`), idempotência de e-mails e verificação de contato (`contact_verifications` e `users.email_verified`) são criadas e atualizadas automaticamente de forma idempotente pelo bootstrap da API (`backend/src/database/db.ts`).

O worker roda junto com cada instância da API; o bloqueio de linhas permite múltiplas instâncias. Configure retenção/arquivamento de eventos `DELIVERED` e monitore eventos `FAILED`, que param após oito tentativas. Entregas externas são *at least once*: um processo pode cair depois do recebimento pelo destino e antes de gravar `DELIVERED`, por isso o destino precisa respeitar a chave de idempotência.

## Configuração do adaptador de e-mail

Defina `EMAIL_DELIVERY_URL` e `EMAIL_DELIVERY_TOKEN` somente no ambiente do backend. O endpoint configurado deve aceitar `POST` com `Authorization: Bearer <token>` e `Idempotency-Key: <chave>`, além do JSON:

```json
{
  "to": "tutor@example.com",
  "recipientName": "Nome do tutor",
  "subject": "Confirmação VetCare",
  "text": "Conteúdo em texto simples",
  "idempotencyKey": "chave-estável"
}
```

Ele deve deduplicar solicitações pela chave e responder com status 2xx após aceitar a mensagem. O VetCare não inclui credenciais de um fornecedor específico. Em produção, o cadastro retorna indisponibilidade se essas duas variáveis não estiverem configuradas. Enquanto o adaptador não estiver configurado, eventos de e-mail permanecem pendentes no outbox e são retomados quando as variáveis estiverem disponíveis.

## Webhooks

Um membro com papel de proprietário ou administrador cria a assinatura em `POST /api/webhooks`, escolhendo eventos de agendamento. A resposta de criação mostra o segredo uma única vez. Guarde `WEBHOOK_ENCRYPTION_KEY` (32 ou mais caracteres aleatórios) em um gerenciador de segredos; trocar a chave sem migrar os segredos cifrados impede sua leitura. Em produção, URLs devem usar HTTPS e resolver exclusivamente para endereços IP públicos. Redirecionamentos não são seguidos.

Os tipos emitidos são `appointment.created`, `appointment.updated`, `appointment.status_changed` e `appointment.deleted`. Para validar a assinatura, calcule HMAC-SHA256 sobre os bytes exatos do corpo recebido e compare em tempo constante com o valor hexadecimal após `v1=`.

## Limites e escopo operacional

O rate limit compartilhado depende da migração 004. Em indisponibilidade do banco, o limitador preserva proteção por processo, mas os limites deixam de ser globais até a conexão voltar. O resumo copiável ajuda a interoperar com ERPs existentes sem supor API proprietária; integrações automáticas dependem do endpoint de webhook de cada clínica.

O modo em memória é apropriado apenas para desenvolvimento e continua sem persistência durável de fila. Para ambiente de produção, use PostgreSQL e aplique as migrações antes de subir as instâncias.
