
import type { Metadata } from 'next';
import { Noto_Sans_Lao } from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from '@/context/auth-context';

const notoSansLao = Noto_Sans_Lao({ 
  subsets: ['lao'], 
  variable: '--font-body',
  weight: ['400', '500', '600', '700'] 
});

export const metadata: Metadata = {
  title: 'MeetingBooking',
  description: 'Intelligent meeting scheduling and room booking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className={`${notoSansLao.variable} font-body antialiased bg-background`}>
        <AuthProvider>
          {children}
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
