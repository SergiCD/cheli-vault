import { Outlet, createRootRoute } from '@tanstack/react-router'
import { ThemeToggle } from '@/components/ThemeToggle'

// The frame every page shares: the theme button, and <Outlet /> where the
// current page is drawn.
export const Route = createRootRoute({
  component: () => (
    <div className="min-h-dvh">
      <ThemeToggle />
      <Outlet />
    </div>
  ),
})
