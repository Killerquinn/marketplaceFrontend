import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { serverCartQuery } from './queries'

/** undefined while it isn't known yet. */
export function useIsLoggedIn(): boolean | undefined {
  const { data } = useQuery(serverCartQuery)
  return data === undefined ? undefined : data !== null
}

/** Loads the cart again, which also notices the new session cookie. */
export function useRefreshSession() {
  const client = useQueryClient()
  return async () => {
    client.removeQueries({ queryKey: ['orders'] })
    await client.fetchQuery({ ...serverCartQuery, staleTime: 0 })
  }
}

export function useLogout() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api('/auth/logout', 'POST'),
    onSuccess: () => {
      client.setQueryData(serverCartQuery.queryKey, null)
      client.removeQueries({ queryKey: ['orders'] })
    },
  })
}
