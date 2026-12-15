
import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/index';
import { USER_PREFERENCES_STORAGE_KEY } from '../repositories/index';
import { RouteTransition } from '../components/RouteTransition';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'VetCare | Agendamento veterinário', template: '%s | VetCare' },
  description: 'Sistema de gestão veterinária com agendamento.',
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
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <script src="https://unpkg.com/@phosphor-icons/web" async></script>
      </head>

      <body className="font-sans text-slate-800 antialiased bg-slate-50 selection:bg-emerald-500/20 selection:text-emerald-900" suppressHydrationWarning>
            <script
              id="theme-initialization"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: themeInitializationScript }}
            />
            <RouteTransition>
              <AuthProvider>{children}</AuthProvider>
            </RouteTransition>
          </body>
        </html>
        );
}
