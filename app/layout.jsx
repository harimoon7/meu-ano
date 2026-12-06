import { Quicksand, Nunito, Plus_Jakarta_Sans } from 'next/font/google';
import Shell from '@/components/Shell';
import { bootScript } from '@/lib/theme';
import './globals.css';

const fofo = Quicksand({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-fofo' });
const moderno = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-moderno' });
const body = Nunito({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--f-body' });

export const metadata = {
  title: 'Meu Ano',
  description: 'Hábitos, humor, metas, diário, estudos, livros e séries.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Meu Ano', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fff6f9',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${fofo.variable} ${moderno.variable} ${body.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: bootScript }} /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
