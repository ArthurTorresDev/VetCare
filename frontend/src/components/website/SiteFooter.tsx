import Link from 'next/link';
import { VetCareLogo } from '../ui/VetCareLogo';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="vc-web-container py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <VetCareLogo size="small" subtitle="Veterinary Management Platform" />
            <p className="mt-4 max-w-sm text-base leading-7 text-content-secondary">
              Gestão veterinária com inteligência, organização e cuidado. Plataforma tecnológica
              desenvolvida para simplificar a operação diária de clínicas veterinárias.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-content-strong">
              Plataforma
            </h3>
            <ul className="mt-4 space-y-3 text-base text-content-secondary">
              <li><Link href="/plataforma" className="hover:text-brand-text">Plataforma</Link></li>
              <li><Link href="/funcionalidades" className="hover:text-brand-text">Funcionalidades</Link></li>
              <li><Link href="/planos" className="hover:text-brand-text">Planos</Link></li>
              <li><Link href="/blog" className="hover:text-brand-text">Blogs</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-content-strong">
              Suporte
            </h3>
            <ul className="mt-4 space-y-3 text-base text-content-secondary">
              <li><Link href="/duvidas" className="hover:text-brand-text">Perguntas frequentes</Link></li>
              <li><Link href="/duvidas#seguranca" className="hover:text-brand-text">Segurança e dados</Link></li>
              <li><Link href="/login?mode=cadastro" className="hover:text-brand-text">Criar conta</Link></li>
              <li><Link href="/privacidade" className="hover:text-brand-text">Privacidade (LGPD)</Link></li>
              <li><Link href="/termos" className="hover:text-brand-text">Termos de Uso</Link></li>
              <li><Link href="/cookies" className="hover:text-brand-text">Política de Cookies</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-content-strong">
              Acesso ao sistema
            </h3>
            <p className="mt-4 text-base text-content-secondary">
              Já utiliza a VetCare na sua clínica?
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-brand-primary px-5 text-base font-bold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                Entrar no painel
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 text-sm text-content-muted sm:flex-row sm:items-center">
          <p>© {year} VetCare. Todos os direitos reservados.</p>
          <p>VetCare é a marca. A Plataforma VetCare é um sistema SaaS para clínicas veterinárias.</p>
        </div>
      </div>
    </footer>
  );
}
