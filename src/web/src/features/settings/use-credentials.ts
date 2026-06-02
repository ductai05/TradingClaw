import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  notifyCredentialDeleted,
  notifyCredentialFailed,
  notifyCredentialRotated,
} from "@/components/shared/toast-events"
import {
  deleteCredential,
  listCredentials,
  rotateCredential,
  type CredentialRecord,
  type RotateCredentialInput,
} from "./credentials-api"

export const CREDENTIALS_QUERY_KEY = ["credentials"] as const

export function useCredentials() {
  return useQuery({
    queryKey: CREDENTIALS_QUERY_KEY,
    queryFn: listCredentials,
    retry: false,
  })
}

export function useRotateCredential() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: RotateCredentialInput) => rotateCredential(input),
    onError: (error) => {
      notifyCredentialFailed("rotate", error instanceof Error ? error : new Error("Credential rotation failed."))
    },
    onSuccess: (credential: CredentialRecord) => {
      queryClient.setQueryData<CredentialRecord[]>(CREDENTIALS_QUERY_KEY, (current) =>
        current?.map((item) => (item.exchangeName === credential.exchangeName ? credential : item)) ?? [
          credential,
        ],
      )
      void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
      notifyCredentialRotated()
    },
  })
}

export function useDeleteCredential() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (exchangeName: string) => deleteCredential(exchangeName),
    onError: (error) => {
      notifyCredentialFailed("delete", error instanceof Error ? error : new Error("Credential deletion failed."))
    },
    onSuccess: (_result, exchangeName) => {
      queryClient.setQueryData<CredentialRecord[]>(CREDENTIALS_QUERY_KEY, (current) =>
        current?.filter((item) => item.exchangeName !== exchangeName) ?? [],
      )
      void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
      notifyCredentialDeleted()
    },
  })
}
