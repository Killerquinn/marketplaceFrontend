import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError, isStatus } from './api/client'
import { serverCartQuery } from './api/queries'
import { loginPath } from './lib/next'
import { showError } from './lib/toast'

declare module '@tanstack/react-query' {
  interface Register {
    /** silent: the component shows its own errors. A 401 is always handled here. */
    mutationMeta: { silent?: boolean }
  }
}

/** navigate comes from the router, because this code runs outside of React. */
export function createQueryClient(navigate: (path: string) => void): QueryClient {
  function onUnauthorized() {
    client.setQueryData(serverCartQuery.queryKey, null)
    // Checkout has its own login form.
    if (location.pathname !== '/checkout' && location.pathname !== '/login') {
      navigate(loginPath(location.pathname + location.search))
    }
  }

  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isStatus(error, 401)) onUnauthorized()
        // Without data the page shows the error itself.
        else if (query.state.data !== undefined) showError(error)
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (isStatus(error, 401)) onUnauthorized()
        else if (!mutation.meta?.silent) showError(error)
      },
    }),
  })
  return client
}
