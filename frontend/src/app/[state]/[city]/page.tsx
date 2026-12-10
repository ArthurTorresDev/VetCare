import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchPublicClinics, publicSiteUrl } from '../../../lib/public-clinics';

interface CityPageProps {
  params: Promise<{ state: string; city: string }>;
}

export const revalidate = 300;

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { state, city } = await params;
  const clinics = await fetchPublicClinics({ state, city });
  const cityName = clinics[0]?.city || city.replace(/-/g, ' ');
  const stateName = clinics[0]?.stateName || state.toUpperCase();
  return {
    title: `Clínicas veterinárias em ${cityName} | VetCare`,
    description: `Encontre clínicas veterinárias em ${cityName}, ${stateName}, consulte serviços e entre em contato para agendar atendimento para seu pet.`,
    alternates: { canonical: publicSiteUrl(`/${state.toLowerCase()}/${city.toLowerCase()}`) },
    robots: clinics.length ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function CityDirectoryPage({ params }: CityPageProps) {
  const { state, city } = await params;
  const clinics = await fetchPublicClinics({ state, city });
  if (!clinics.length) notFound();

  const cityName = clinics[0].city;
  const stateName = clinics[0].stateName;
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-slate-500">
          <Link href="/" className="rounded hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">VetCare</Link>
          <span aria-hidden="true"> / </span><span>{stateName}</span>
          <span aria-hidden="true"> / </span><span aria-current="page" className="font-medium text-slate-700">{cityName}</span>
        </nav>
        <header className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-emerald-700">Encontre atendimento para seu pet</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Clínicas veterinárias em {cityName}</h1>
          <p className="mt-3 max-w-2xl text-slate-600">Consulte clínicas, conheça os serviços oferecidos e fale diretamente com a equipe para agendar.</p>
        </header>
        <ul className="grid gap-4 md:grid-cols-2" aria-label={`Clínicas veterinárias em ${cityName}`}>
          {clinics.map((clinic) => (
            <li key={clinic.id}>
              <article className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900">
                  <Link className="rounded hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600" href={`/${state.toLowerCase()}/${city.toLowerCase()}/${clinic.slug}`}>{clinic.name}</Link>
                </h2>
                <address className="mt-2 not-italic text-sm leading-6 text-slate-600">{clinic.address}<br />{clinic.city}, {clinic.stateCode}</address>
                {clinic.description && <p className="mt-3 line-clamp-3 text-sm text-slate-600">{clinic.description}</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2" href={`/${state.toLowerCase()}/${city.toLowerCase()}/${clinic.slug}`}>Ver clínica e serviços</Link>
                  <a className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2" href={`tel:${clinic.phone}`}>Ligar</a>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
