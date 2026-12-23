import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '../context/index';
import { USER_PREFERENCES_STORAGE_KEY } from '../repositories/index';
import { RouteTransition } from '../components/RouteTransition';
import { CookieConsent } from '../components/website/CookieConsent';
import { AnalyticsLoader } from '../components/website/AnalyticsLoader';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-inter',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-manrope',
});

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GSC_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#0F1715' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'VetCare | Sistema de gestão para clínicas veterinárias',
    template: '%s | VetCare',
  },
  description:
    'Gestão veterinária com inteligência, organização e cuidado. Centralize agendamentos, tutores, pets, serviços, veterinários e indicadores da sua clínica em um só lugar.',
  keywords: [
    'sistema de gestão para clínicas veterinárias',
    'software veterinário',
    'gestão veterinária',
    'sistema para clínica veterinária',
    'software para clínica veterinária',
    'sistema de agendamento veterinário',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: GSC_VERIFICATION ? { google: GSC_VERIFICATION } : undefined,
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'VetCare',
    title: 'VetCare | Sistema de gestão para clínicas veterinárias',
    description:
      'Organize sua operação, centralize informações e simplifique a rotina da sua clínica veterinária com a VetCare.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VetCare | Sistema de gestão para clínicas veterinárias',
    description:
      'Organize sua operação, centralize informações e simplifique a rotina da sua clínica veterinária com a VetCare.',
  },
  icons: {
    icon: '/favicon.png',
  },
};

const themeInitializationScript = `
  try {
    const savedTheme = localStorage.getItem(${JSON.stringify(USER_PREFERENCES_STORAGE_KEY)});
    document.documentElement.dataset.theme = JSON.parse(savedTheme || 'null') === 'dark' ? 'dark' : 'light';
  } catch {
    document.documentElement.dataset.theme = 'light';
  }
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      data-theme="light"
      className={`${inter.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <script src="https://unpkg.com/@phosphor-icons/web" async></script>
      </head>

      <body
        className="font-sans text-content bg-surface-canvas antialiased selection:bg-brand-500/20 selection:text-brand-900"
        suppressHydrationWarning
      >
        <a href="#main-content" className="skip-link">
          Ir para o conteúdo principal
        </a>
        <script
          id="theme-initialization"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeInitializationScript }}
        />
        <RouteTransition>
          <AuthProvider>{children}</AuthProvider>
        </RouteTransition>
        <CookieConsent />
        <AnalyticsLoader measurementId={GA_MEASUREMENT_ID} />
      </body>
    </html>
  );
}
