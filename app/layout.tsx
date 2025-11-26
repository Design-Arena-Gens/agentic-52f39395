import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Under 25 Like Agent',
  description: 'Automated agent for liking posts on Under 25 app',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
