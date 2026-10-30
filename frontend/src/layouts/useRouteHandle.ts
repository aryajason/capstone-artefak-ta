import { useMatches } from 'react-router'
import type { Role } from '../types/index.ts'

// Extra information a route carries in its `handle` (see src/router.tsx).
export type RouteHandle = {
  title?: string // the page name shown in the top bar
  role?: Role // only this role may open the route and the routes inside it
}

// Combines the handle of the current page with the handles of the route groups around it.
// If both set the same thing, the page's own value wins.
export function useRouteHandle(): RouteHandle {
  const matches = useMatches()
  return Object.assign({}, ...matches.map((match) => (match.handle ?? {}) as RouteHandle))
}
