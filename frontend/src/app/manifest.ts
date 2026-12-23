import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VetCare — Gestão para clínicas veterinárias',
    short_name: 'VetCare',
    description:
      'Plataforma SaaS de gestão veterinária com agenda, tutores, pets, serviços, equipe clínica, auditoria e relatórios.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#15965b',
    lang: 'pt-BR',
    icons: [
      {
        src: '/favicon.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  };
}
