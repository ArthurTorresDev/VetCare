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
  title: 'Política de Cookies',
  description:
    'Entenda quais dados de armazenamento local e cookies são usados na VetCare e como gerenciar seu consentimento.',
  alternates: { canonical: publicSiteUrl('/cookies') },
};

export default function CookiesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Política de Cookies', path: '/cookies' },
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
              <li className="font-semibold text-content-primary">Política de Cookies</li>
            </ol>
          </nav>

          <h1 className="vc-web-page-title">Política de Cookies e Armazenamento Local</h1>
          <p className="mt-4 text-base leading-7 text-content-secondary">
            Explicamos de forma transparente como a VetCare utiliza o armazenamento do navegador e
            cookies opcionais de análise de audiência.
          </p>

          <div className="mt-10 space-y-8 text-base leading-7 text-content-secondary">
            <section aria-labelledby="cookies-essenciais">
              <h2 id="cookies-essenciais" className="font-display text-xl font-bold text-content-strong">
                1. Armazenamento estritamente necessário
              </h2>
              <p className="mt-3">
                Estes itens são indispensáveis para o funcionamento básico da interface e não
                dependem de consentimento opcional:
              </p>
              <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
                <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-muted text-content-strong">
                      <th className="px-4 py-3 font-semibold">Chave</th>
                      <th className="px-4 py-3 font-semibold">Finalidade</th>
                      <th className="px-4 py-3 font-semibold">Origem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="px-4 py-3 font-mono text-xs">vetcare_auth_token</td>
                      <td className="px-4 py-3">Sessão autenticada na plataforma</td>
                      <td className="px-4 py-3">localStorage</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono text-xs">vetcare_auth_user</td>
                      <td className="px-4 py-3">Dados básicos do perfil em sessão</td>
                      <td className="px-4 py-3">localStorage</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono text-xs">vetcare_cookie_consent</td>
                      <td className="px-4 py-3">Registra sua escolha de privacidade</td>
                      <td className="px-4 py-3">localStorage</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono text-xs">Preferência de tema</td>
                      <td className="px-4 py-3">Mantém modo claro ou escuro</td>
                      <td className="px-4 py-3">localStorage</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="cookies-analise">
              <h2 id="cookies-analise" className="font-display text-xl font-bold text-content-strong">
                2. Cookies opcionais de análise de audiência
              </h2>
              <p className="mt-3">
                Quando a variável de ambiente de medição (Google Analytics 4) está habilitada em
                produção, o script só é carregado <strong>após você clicar em “Aceitar todos”</strong>{' '}
                no aviso de privacidade. Caso escolha “Apenas essenciais”, nenhum script de análise
                será carregado.
              </p>
            </section>

            <section aria-labelledby="cookies-gerenciar">
              <h2 id="cookies-gerenciar" className="font-display text-xl font-bold text-content-strong">
                3. Como alterar sua preferência
              </h2>
              <p className="mt-3">
                Você pode limpar os dados do site diretamente nas configurações do seu navegador a
                qualquer momento. Na visita seguinte, o aviso de consentimento será exibido
                novamente para que você possa registrar uma nova escolha.
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6 text-sm">
            <Link href="/privacidade" className="font-semibold text-brand-text hover:underline">
              Política de Privacidade
            </Link>
            <span aria-hidden="true" className="text-content-muted">•</span>
            <Link href="/termos" className="font-semibold text-brand-text hover:underline">
              Termos de Uso
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
