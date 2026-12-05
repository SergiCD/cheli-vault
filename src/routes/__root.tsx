import { Outlet, createRootRoute } from '@tanstack/react-router'

// The frame every page shares. <Outlet /> is where the current page is drawn.
export const Route = createRootRoute({
  component: () => (
    <div className="min-h-dvh">
      <Outlet />
    </div>
  ),
})
