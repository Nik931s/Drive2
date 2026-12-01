import { Bebas_Neue, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { LocationProvider } from '@/components/LocationProvider';
import Header from '@/components/Header';

const display = Bebas_Neue({ subsets: ['latin'], variable: '--font-display', weight: '400' });
const body = Inter({ subsets: ['latin'], variable: '--font-body' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], variable: '--font-mono', weight: ['400', '500', '600'] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="bg-concrete font-body text-ink antialiased">
        <LocationProvider>
          <Header />
          {children}
        </LocationProvider>
      </body>
    </html>
  );
}
