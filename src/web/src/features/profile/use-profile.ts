import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { notifyProfileSaved } from "@/components/shared/toast-events"
import type { ProfileFormValues } from "@/features/settings/types"
import {
  createProfile,
  getProfile,
  updateProfile,
  type Profile,
  type ProfileCreateInput,
} from "./profile-api"

export const PROFILE_QUERY_KEY = ["profile"] as const

interface UseProfileOptions {
  enabled?: boolean
}

export function useProfile(options: UseProfileOptions = {}) {
  return useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: getProfile,
    enabled: options.enabled ?? true,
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

export function useCreateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ProfileCreateInput) => createProfile(input),
    onSuccess: (profile: Profile) => {
      queryClient.setQueryData(PROFILE_QUERY_KEY, profile)
      void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY, refetchType: "none" })
    },
  })
}
