import { Quicksand, Nunito } from 'next/font/google';
import Shell from '@/components/Shell';
import './globals.css';

const title = Quicksand({ subsets: ['latin'], weight: ['600', '700'], variable: '--f-title' });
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fff6f9' },
    { media: '(prefers-color-scheme: dark)', color: '#241726' },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${title.variable} ${body.variable}`}>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
