import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { PlanFeatures } from './types'

export const usePlanFeatures = () =>
  useQuery({
    queryKey: ['plan-features'],
    queryFn: () => api<PlanFeatures>('/recruitment/plan-features'),
    staleTime: 60_000,
  })
