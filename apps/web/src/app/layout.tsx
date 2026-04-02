import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Kenimi',
  description: 'Plateforme SaaS de gestion 1RM pour kinésithérapeutes',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
