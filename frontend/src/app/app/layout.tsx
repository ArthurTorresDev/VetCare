import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Painel da Clínica',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
