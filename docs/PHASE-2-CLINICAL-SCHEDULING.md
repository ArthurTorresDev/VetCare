# Etapa 2 — triagem, disponibilidade e visitas multi-pet

- Cada serviço recebe perguntas universais de triagem e perguntas adicionais por categoria. As respostas ficam registradas em `appointments.triage_answers`.
- Sangramento intenso, dificuldade respiratória, convulsão e suspeita de intoxicação interrompem a reserva comum na interface e na API. Configure `EMERGENCY_CONTACT_PHONE` na API para exibir a ação telefônica do plantão.
- A seleção de vários pets gera reservas consecutivas com o mesmo profissional. A lista é validada e inserida em uma transação única.
- A disponibilidade cruza profissional, recurso compartilhado (`required_resource`) e buffer de higienização. O padrão é 15 minutos por serviço e pode ser ajustado em `resource_buffer_minutes`.
- Locks consultivos do PostgreSQL, ordenados por profissional e recurso, serializam reservas concorrentes antes da verificação final e da gravação.

## Atualização de banco existente

O bootstrap da API (`backend/src/database/db.ts`) adiciona automaticamente e de forma idempotente as colunas, índices e constraints necessários na inicialização. O buffer aceita valores entre 0 e 240 minutos.

## Limites desta etapa

A interface atual oferece um serviço comum para os pets selecionados; a API já aceita pares pet/serviço diferentes na mesma reserva. A disponibilidade usa o nome de profissional do modelo legado. O vínculo a IDs de profissionais e ao contexto de clínica da Etapa 1 precisa acompanhar a migração multi-tenant antes da abertura de reservas públicas.
