# Etapa 3 — páginas públicas e SEO técnico

- Páginas de cidade e clínica são Server Components do Next.js com ISR de cinco minutos: `/{sigla-estado}/{cidade}` e `/{sigla-estado}/{cidade}/{slug-clinica}`.
- Perfis públicos são publicados apenas com `is_public = true` e localização completa. Clínica, contato, endereço e serviços selecionados são lidos de endpoints anônimos com cache HTTP.
- Cada perfil emite JSON-LD `VeterinaryCare`, `PostalAddress`, `OfferCatalog` e `ReserveAction`, além de canonical e Open Graph. O botão de ação leva ao WhatsApp da clínica (ou telefone quando não há WhatsApp).
- `sitemap.xml` lista cidades e clínicas públicas; `robots.txt` referencia o sitemap e exclui login e API.
- `PATCH /api/clinics/:id/public-profile` permite que proprietários e administradores atualizem conteúdo, localização, contato de plantão, estado de publicação e a lista explícita de serviços públicos. Serviços só aparecem após associação a `clinic_public_services`.

## Configuração e banco

Configure `NEXT_PUBLIC_SITE_URL` para o domínio canônico do frontend e `API_BASE_URL` para a origem da API acessível pelo servidor Next. As colunas públicas de `clinics` e a tabela `clinic_public_services` são provisionadas automaticamente no bootstrap da API (`backend/src/database/db.ts`).

## Fluxo de reserva

A página oferece solicitação direta pelo WhatsApp/telefone e a ação correspondente no Schema.org. A persistência de reservas a partir da página pública aguarda o contexto de clínica e identidade tutor-clínica; a API atual de agendamentos exige autenticação e ainda usa o modelo legado por usuário.
