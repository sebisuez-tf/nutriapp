import { redirect } from 'next/navigation'

// DECISIÓN: Landing SaaS oculta para uso personal de Annette — redirige a login directamente.
export default function RootPage() {
  redirect('/login')
}
