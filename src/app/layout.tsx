import type { Metadata, Viewport } from 'next';
import { PlannerProvider } from '@/lib/store';
import BarraNavegacao from '@/components/BarraNavegacao';
import SincronizarAvisos from '@/components/SincronizarAvisos';
import './globals.css';

export const metadata: Metadata = {
  title: 'Planner Diário',
  description: 'Meu organizador pessoal: água, remédios, tarefas e eventos do dia.',
  appleWebApp: {
    capable: true,
    title: 'Planner',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/apple-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#FCFAFF',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR">
      <body>
        <PlannerProvider>
          {children}
          <BarraNavegacao />
          <SincronizarAvisos />
        </PlannerProvider>
      </body>
    </html>
  );
}
