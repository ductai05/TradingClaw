import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { notifyProfileSaved } from "@/components/shared/toast-events"
import type { ProfileFormValues } from "@/features/settings/types"
import { getProfile, updateProfile, type Profile } from "./profile-api"

export const PROFILE_QUERY_KEY = ["profile"] as const

export function useProfile() {
  return useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: getProfile,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ProfileFormValues) => updateProfile(input),
    onSuccess: (profile: Profile) => {
      queryClient.setQueryData(PROFILE_QUERY_KEY, profile)
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY, refetchType: "none" })
      notifyProfileSaved()
    },
  })
}
