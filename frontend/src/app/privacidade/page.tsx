import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Política de Privacidade (LGPD)',
  description:
    'Como a VetCare trata dados pessoais conforme a LGPD (Lei nº 13.709/2018), bases legais, segurança, retenção e direitos dos titulares.',
  alternates: { canonical: publicSiteUrl('/privacidade') },
};

export default function PrivacidadePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Política de Privacidade', path: '/privacidade' },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteHeader />

      <main id="main-content" className="py-[var(--vc-web-section-y-compact)]">
        <div className="vc-web-container max-w-4xl">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-content-primary">Política de Privacidade</li>
            </ol>
          </nav>

          <h1 className="vc-web-page-title">Política de Privacidade</h1>
          <p className="mt-4 text-sm text-content-muted">
            Documento informativo elaborado conforme a Lei Geral de Proteção de Dados (Lei nº
            13.709/2018 — LGPD). Recomenda-se revisão jurídica especializada antes da publicação
            comercial definitiva para incluir razão social, CNPJ e contato formal do Encarregado
            (DPO).
          </p>

          <div className="mt-10 space-y-8 text-base leading-7 text-content-secondary">
            <section aria-labelledby="priv-dados">
              <h2 id="priv-dados" className="font-display text-xl font-bold text-content-strong">
                1. Quais dados tratamos
              </h2>
              <p className="mt-3">
                A VetCare trata apenas os dados necessários para o funcionamento do sistema de
                gestão veterinária:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>
                  <strong>Contas de usuários da clínica:</strong> nome, e-mail, telefone, papel de
                  acesso (ADMIN, VET, RECEPTIONIST, CLIENT), senha protegida por hash criptográfico
                  e, opcionalmente, foto de perfil.
                </li>
                <li>
                  <strong>Operação clínica inserida pela própria clínica:</strong> cadastro de
                  tutores, pets, agendamentos, serviços, veterinários (incluindo CRMV) e registros
                  de auditoria operacional.
                </li>
                <li>
                  <strong>Dados técnicos e de segurança:</strong> endereço IP e cabeçalho de
                  navegador usados em controles de autenticação, limitação de requisições (rate
                  limit) e prevenção de abuso.
                </li>
                <li>
                  <strong>Cobrança de planos:</strong> quando uma clínica contrata um plano pago, o
                  processamento de pagamento é intermediado pelo Mercado Pago, com registro das
                  transações de assinatura vinculadas à clínica.
                </li>
              </ul>
            </section>

            <section aria-labelledby="priv-bases">
              <h2 id="priv-bases" className="font-display text-xl font-bold text-content-strong">
                2. Finalidades e bases legais
              </h2>
              <p className="mt-3">
                O tratamento de dados não se baseia apenas em consentimento. Conforme o contexto,
                aplicam-se:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>
                  <strong>Execução de contrato (art. 7º, V):</strong> autenticação, agenda, gestão
                  de clínicas, assinaturas e suporte operacional.
                </li>
                <li>
                  <strong>Cumprimento de obrigação legal ou regulatória (art. 7º, II):</strong>{' '}
                  registros fiscais, de faturamento e guarda de logs exigidos por lei.
                </li>
                <li>
                  <strong>Legítimo interesse (art. 7º, IX):</strong> segurança da informação,
                  prevenção a fraudes, auditoria de ações críticas e melhoria da estabilidade da
                  plataforma.
                </li>
                <li>
                  <strong>Consentimento (art. 7º, I):</strong> ativação opcional de scripts de
                  análise de audiência (como Google Analytics 4, quando configurado), gerenciado
                  pelo aviso de cookies.
                </li>
              </ul>
            </section>

            <section aria-labelledby="priv-compartilhamento">
              <h2 id="priv-compartilhamento" className="font-display text-xl font-bold text-content-strong">
                3. Compartilhamento com terceiros
              </h2>
              <p className="mt-3">
                Para operar a infraestrutura da aplicação, dados estritamente necessários podem ser
                processados por provedores tecnológicos contratados: banco de dados e armazenamento
                de mídia (Supabase), hospedagem da API e da interface web, processamento de
                pagamentos (Mercado Pago) e consulta de feriados nacionais públicos (BrasilAPI). A
                VetCare não comercializa dados pessoais.
              </p>
            </section>

            <section aria-labelledby="priv-seguranca">
              <h2 id="priv-seguranca" className="font-display text-xl font-bold text-content-strong">
                4. Segurança e retenção
              </h2>
              <p className="mt-3">
                Adotamos autenticação baseada em token JWT com revogação persistente, controle de
                acesso por perfil (RBAC), limitação de taxa em endpoints sensíveis, cabeçalhos HTTP
                de segurança e verificação criptográfica de assinatura HMAC em webhooks de
                pagamento. Os dados são mantidos enquanto a conta estiver ativa ou pelo prazo
                necessário ao cumprimento de obrigações legais.
              </p>
            </section>

            <section aria-labelledby="priv-direitos">
              <h2 id="priv-direitos" className="font-display text-xl font-bold text-content-strong">
                5. Direitos dos titulares
              </h2>
              <p className="mt-3">
                Nos termos do art. 18 da LGPD, o titular pode solicitar confirmação de tratamento,
                acesso, correção de dados incompletos ou desatualizados, anonimização, bloqueio,
                eliminação ou revogação de consentimento. Usuários autenticados já podem atualizar
                seus dados cadastrais, alterar sua senha e excluir a própria conta diretamente nas
                configurações de perfil do painel.
              </p>
            </section>

            <section aria-labelledby="priv-contato">
              <h2 id="priv-contato" className="font-display text-xl font-bold text-content-strong">
                6. Atualizações e contato de privacidade
              </h2>
              <p className="mt-3">
                Esta política pode ser atualizada para refletir melhorias técnicas ou alterações
                regulatórias. Antes da disponibilização comercial final, o controlador deve inserir
                aqui seu canal oficial de contato do Encarregado pelo Tratamento de Dados Pessoais
                (DPO).
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6 text-sm">
            <Link href="/termos" className="font-semibold text-brand-text hover:underline">
              Termos de Uso
            </Link>
            <span aria-hidden="true" className="text-content-muted">•</span>
            <Link href="/cookies" className="font-semibold text-brand-text hover:underline">
              Política de Cookies
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
