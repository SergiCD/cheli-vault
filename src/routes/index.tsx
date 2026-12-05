import { createFileRoute } from '@tanstack/react-router'

// The home page: the component grid and search arrive in the next PR.
export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Cheli Vault</h1>
      <p className="mt-3 text-muted">Componentes, tipografías y recursos en un solo sitio.</p>
    </main>
  )
}
