import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: {
    default: 'NutriApp — Plataforma para nutricionistas',
    template: '%s | NutriApp',
  },
  description:
    'Gestioná tu consultorio de nutrición de forma profesional. Planes alimentarios, seguimiento de pacientes, turnos y más.',
  keywords: ['nutricionista', 'planes alimentarios', 'seguimiento pacientes', 'NutriApp'],
  authors: [{ name: 'NutriApp' }],
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: 'NutriApp',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="bottom-right"
          richColors
          toastOptions={{
            classNames: {
              toast: 'font-sans',
            },
          }}
        />
      </body>
    </html>
  )
}
