import { Quicksand, Nunito, Plus_Jakarta_Sans, Poppins, Comfortaa, Lora, Playfair_Display, Caveat, Atkinson_Hyperlegible } from 'next/font/google';
import Shell from '@/components/Shell';
import { bootScript } from '@/lib/theme';
import './globals.css';

const fofo = Quicksand({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-fofo' });
const moderno = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-moderno' });
const body = Nunito({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-nunito' });
// opcionais: só são baixadas quando a pessoa escolhe a fonte
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-poppins', preload: false });
const comfortaa = Comfortaa({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-comfortaa', preload: false });
const lora = Lora({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-lora', preload: false });
const playfair = Playfair_Display({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-playfair', preload: false });
const caveat = Caveat({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-caveat', preload: false });
const atkinson = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-atkinson', preload: false });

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
    <html lang="pt-BR" className={[fofo, moderno, body, poppins, comfortaa, lora, playfair, caveat, atkinson].map((f) => f.variable).join(' ')} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: bootScript }} /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
