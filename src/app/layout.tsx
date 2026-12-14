import type { Metadata } from 'next';
import { Alegreya_Sans, Cinzel } from 'next/font/google';
import { GAME_NAME, GAME_TAGLINE } from '@/lib/game';
import './globals.css';
import Providers from './Providers';

const cinzel = Cinzel({ subsets: ['latin'], display: 'swap', variable: '--font-display' });
const alegreyaSans = Alegreya_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
  variable: '--font-body',
});

export const metadata: Metadata = {
  title: GAME_NAME,
  description: GAME_TAGLINE,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cinzel.variable} ${alegreyaSans.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
