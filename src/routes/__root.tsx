import { Outlet, createRootRoute } from '@tanstack/react-router'
import { SiteFooter } from '@/components/SiteFooter'
import { ThemeToggle } from '@/components/ThemeToggle'

// The frame every page shares: the theme button, <Outlet /> where the
// current page is drawn, and the footer.
export const Route = createRootRoute({
  component: () => (
    <div className="flex min-h-dvh flex-col">
      <ThemeToggle />
      <div className="flex-1">
        <Outlet />
      </div>
      <SiteFooter />
    </div>
  ),
})
