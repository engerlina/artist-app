import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Marcos - Watercolor Art Studio',
  description: 'Transform your images into beautiful watercolor paintings using AI',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
