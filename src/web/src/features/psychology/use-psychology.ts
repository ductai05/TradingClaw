import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  fetchPsychologyScore,
  syncPsychologyLog,
  type PsychologyLogInput,
} from "./psychology-api"

export function usePsychologyScore() {
  return useQuery({
    queryKey: ["psychology-score"],
    queryFn: fetchPsychologyScore,
    staleTime: 1000 * 30,
  })
}

export function useSyncPsychologyLog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PsychologyLogInput) => syncPsychologyLog(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["psychology-score"] })
    },
  })
}
