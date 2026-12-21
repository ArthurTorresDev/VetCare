# Integração Mercado Pago — Cobrança VetCare

A integração utiliza **Checkout Pro (Pix, Cartão de Crédito/Débito e Boleto)** via API REST oficial do Mercado Pago (zero SDK pesado), validação de assinatura **HMAC-SHA256** (`x-signature`), reconsulta obrigatória do pagamento em `/v1/payments/:id` e gravação idempotente em `billing_transactions`.

## 1. Variáveis de ambiente no backend

Configure no `.env` local e nas variáveis de ambiente de produção (Render), **sem commitar credenciais**:

- `MERCADOPAGO_ACCESS_TOKEN`: token de acesso do Mercado Pago (teste ou produção)
- `MERCADOPAGO_WEBHOOK_SECRET`: assinatura secreta configurada no painel de Webhooks do Mercado Pago
- `MERCADOPAGO_SANDBOX`: `true` em testes/homologação, `false` em produção
- `MERCADOPAGO_NOTIFICATION_URL`: URL pública completa da API terminando em `/api/billing/webhooks/mercadopago`
- `BILLING_SUCCESS_URL`: URL do frontend com `?billing=success`
- `BILLING_PENDING_URL`: URL do frontend com `?billing=pending`
- `BILLING_FAILURE_URL`: URL do frontend com `?billing=failure`

## 2. Configuração do Webhook no painel do Mercado Pago

1. Acesse **Suas integrações → Sua aplicação → Webhooks**.
2. Informe a URL pública da sua API seguida de `/api/billing/webhooks/mercadopago`.
3. Selecione o evento **Pagamentos (`payment`)**.
4. Copie a **Assinatura secreta** gerada e defina em `MERCADOPAGO_WEBHOOK_SECRET`.

## 3. Endpoints disponíveis

| Método | Rota | Acesso | Função |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/billing/plans` | Público | Lista preços mensais em BRL e informa se o gateway está configurado. |
| `POST` | `/api/billing/checkout` | `ADMIN` | Cria preferência de checkout no Mercado Pago e retorna `checkoutUrl`. |
| `GET` | `/api/billing/transactions` | `ADMIN` | Lista as últimas 50 transações da clínica. |
| `POST` | `/api/billing/webhooks/mercadopago` | Assinatura HMAC | Reconsulta o pagamento na API oficial, valida valor, garante idempotência e ativa o plano por 30 dias. |

## 4. Tabela de preços inicial (`PLAN_PRICING_BRL`)

Definida em `backend/src/services/mercadopago.service.ts` (fonte única editável):
- **Free:** R$ 0,00/mês
- **Básico:** R$ 49,90/mês
- **Plus:** R$ 99,90/mês
- **Premium:** R$ 179,90/mês

## 5. Garantias de segurança implementadas

- **Zero confiança no corpo do webhook:** o backend sempre consulta `GET /v1/payments/:id` com `MERCADOPAGO_ACCESS_TOKEN`.
- **HMAC-SHA256 em tempo constante (`crypto.timingSafeEqual`).**
- **Fail-closed em produção:** recusa webhooks (`503`) se `MERCADOPAGO_WEBHOOK_SECRET` não estiver definida.
- **Idempotência dupla:** índice único `idx_billing_tx_provider_payment` no PostgreSQL + checagem antes de atualizar assinatura.
- **Proteção contra pagamento adulterado:** bloqueia ativação (`400 PAYMENT_AMOUNT_MISMATCH`) se o valor aprovado for inferior ao preço do plano.
