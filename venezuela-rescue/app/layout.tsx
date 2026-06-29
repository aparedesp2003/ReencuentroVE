import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
})
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
})

export const metadata: Metadata = {
  title: 'ReencuentroVE — Plataforma de Respuesta al Terremoto de Venezuela',
  description:
    'Busca sobrevivientes, reporta necesidades y ayuda a reunir familias afectadas por el terremoto de Venezuela 2026.',
  keywords: ['Venezuela', 'terremoto', 'desaparecidos', 'sobrevivientes', 'rescate', 'emergencia'],
  openGraph: {
    title: 'ReencuentroVE',
    description: 'Plataforma unificada de respuesta humanitaria — Terremoto Venezuela 2026',
    locale: 'es_VE',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  )
}
