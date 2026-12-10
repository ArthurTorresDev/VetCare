import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  buildWhatsAppUrl,
  fetchPublicClinic,
  formatServiceCategoryLabel,
  publicSiteUrl,
  serializeJsonLd,
} from '../../../../lib/public-clinics';

interface ClinicPageProps {
  params: Promise<{ state: string; city: string; clinicSlug: string }>;
}

export const revalidate = 300;

async function getClinic(params: ClinicPageProps['params']) {
  const { state, city, clinicSlug } = await params;
  return fetchPublicClinic(state, city, clinicSlug);
}

export async function generateMetadata({ params }: ClinicPageProps): Promise<Metadata> {
  const clinic = await getClinic(params);
  if (!clinic) return { title: 'Clínica não encontrada | VetCare', robots: { index: false, follow: false } };
  const description = clinic.description ||
    `${clinic.name} em ${clinic.city}, ${clinic.stateName}. Consulte os serviços veterinários e fale com a clínica para agendar o atendimento do seu pet.`;
  const canonical = publicSiteUrl(`/${clinic.stateCode.toLowerCase()}/${clinic.citySlug}/${clinic.slug}`);
  return {
    title: `${clinic.name} em ${clinic.city} | VetCare`,
    description: description.slice(0, 160),
    alternates: { canonical },
    openGraph: { title: clinic.name, description, url: canonical, type: 'website', locale: 'pt_BR' },
    robots: { index: true, follow: true },
  };
}

export default async function PublicClinicPage({ params }: ClinicPageProps) {
  const clinic = await getClinic(params);
  if (!clinic) notFound();

  const path = `/${clinic.stateCode.toLowerCase()}/${clinic.citySlug}/${clinic.slug}`;
  const whatsapp = buildWhatsAppUrl(clinic.phone, clinic.name);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'VeterinaryCare',
    '@id': `${publicSiteUrl(path)}#clinic`,
    name: clinic.name,
    description: clinic.description || `${clinic.name}, clínica veterinária em ${clinic.city}, ${clinic.stateName}.`,
    url: publicSiteUrl(path),
    telephone: clinic.phone,
    email: clinic.email || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: clinic.address,
      addressLocality: clinic.city,
      addressRegion: clinic.stateCode,
      addressCountry: 'BR',
    },
    areaServed: { '@type': 'City', name: clinic.city },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `Serviços veterinários de ${clinic.name}`,
      itemListElement: clinic.services.map((service) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: service.name,
          description: service.description,
          serviceType: service.category,
          provider: { '@id': `${publicSiteUrl(path)}#clinic` },
        },
        price: Number(service.price).toFixed(2),
        priceCurrency: 'BRL',
      })),
    },
    potentialAction: {
      '@type': 'ReserveAction',
      name: 'Solicitar agendamento veterinário',
      target: whatsapp || `tel:${clinic.phone}`,
      result: { '@type': 'Reservation', name: `Atendimento veterinário em ${clinic.name}` },
    },
  };

  return (
    <main className="min-h-screen bg-white text-slate-800">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <nav aria-label="Navegação da clínica" className="bg-emerald-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
          <Link href={`/${clinic.stateCode.toLowerCase()}/${clinic.citySlug}`} className="rounded font-semibold text-emerald-100 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
            ← Clínicas em {clinic.city}
          </Link>
          <Link href="/" className="rounded text-sm font-bold tracking-wide text-white hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">VetCare</Link>
        </div>
      </nav>

      <section className="bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-4 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_20rem] lg:items-center">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.15em] text-emerald-700">Clínica veterinária · {clinic.city}, {clinic.stateCode}</p>
            <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">{clinic.name}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              {clinic.description || `Conheça os serviços veterinários da ${clinic.name} e entre em contato para encontrar o melhor horário para seu pet.`}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2">Solicitar agendamento</a>}
              <a href={`tel:${clinic.phone}`} className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2">Ligar para a clínica</a>
            </div>
          </div>
          <aside className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Contato e localização</h2>
            <address className="mt-4 not-italic text-sm leading-6 text-slate-600">{clinic.address}<br />{clinic.city}, {clinic.stateName}</address>
            <p className="mt-4"><a className="font-semibold text-emerald-800 hover:underline" href={`tel:${clinic.phone}`}>{clinic.phone}</a></p>
            {clinic.email && <p className="mt-2 break-all text-sm"><a className="text-emerald-800 hover:underline" href={`mailto:${clinic.email}`}>{clinic.email}</a></p>}
            {clinic.emergencyPhone && <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-900"><strong>Plantão:</strong> <a className="font-bold underline" href={`tel:${clinic.emergencyPhone}`}>{clinic.emergencyPhone}</a></p>}
          </aside>
        </div>
      </section>

      <section id="servicos" className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <header className="mb-7 max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-950">Serviços veterinários</h2>
          <p className="mt-2 text-slate-600">Consulte os atendimentos oferecidos e fale com a clínica para verificar disponibilidade e valores.</p>
        </header>
        {clinic.services.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clinic.services.map((service) => (
              <li key={service.id} className="rounded-2xl border border-slate-200 p-5">
                <article>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{formatServiceCategoryLabel(service.category)}</p>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{service.name}</h3>
                  {service.description && <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>}
                  <p className="mt-4 text-sm text-slate-600">Duração estimada: {service.durationMinutes} minutos</p>
                  {Number(service.price) > 0 && <p className="mt-1 font-semibold text-slate-800">A partir de R$ {Number(service.price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>}
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">Entre em contato com a clínica para consultar os serviços disponíveis.</p>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        <p>{clinic.name} · {clinic.city}, {clinic.stateName}</p>
        <p className="mt-1">Perfil público gerenciado pela clínica no VetCare.</p>
      </footer>
    </main>
  );
}
