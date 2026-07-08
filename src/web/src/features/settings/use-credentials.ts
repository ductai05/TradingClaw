import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  notifyCredentialAdded,
  notifyCredentialDeleted,
  notifyCredentialFailed,
  notifyCredentialRotated,
} from "@/components/shared/toast-events"
import {
  deleteCredential,
  listCredentials,
  mapStatus,
  rotateCredential,
  validateCredential,
  type CredentialRecord,
  type CredentialStatus,
  type RotateCredentialInput,
} from "./credentials-api"

export const CREDENTIALS_QUERY_KEY = ["credentials"] as const

export type CredentialMutationOperation = "add" | "rotate"
export type CredentialMutationInput = RotateCredentialInput & {
  operation?: CredentialMutationOperation
}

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
    mutationFn: (input: CredentialMutationInput) =>
      rotateCredential({
        apiKey: input.apiKey,
        exchangeName: input.exchangeName,
        keyLabel: input.keyLabel,
        secretKey: input.secretKey,
      }),
    onError: (error, input) => {
      notifyCredentialFailed(
        input.operation ?? "rotate",
        error instanceof Error ? error : new Error("Credential request failed."),
      )
    },
    onSuccess: (credential: CredentialRecord, input) => {
      queryClient.setQueryData<CredentialRecord[]>(CREDENTIALS_QUERY_KEY, (current) =>
        (current ?? []).some((item) => item.exchangeName === credential.exchangeName)
          ? (current ?? []).map((item) =>
              item.exchangeName === credential.exchangeName ? credential : item,
            )
          : [credential, ...(current ?? [])],
      )
      void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
      
      // Auto-validate immediately after creation/rotation
      validateCredential(credential.exchangeName)
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
        })
        .catch((error) => {
          let status: CredentialStatus = "invalid"
          if (
            error &&
            typeof error === "object" &&
            "payload" in error &&
            error.payload &&
            typeof error.payload === "object" &&
            "status" in error.payload
          ) {
            status = mapStatus(error.payload.status)
          }
          queryClient.setQueryData<CredentialRecord[]>(CREDENTIALS_QUERY_KEY, (current) =>
            (current ?? []).map((item) =>
              item.exchangeName === credential.exchangeName ? { ...item, status } : item,
            ),
          )
          void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
        })

      if (input.operation === "add") {
        notifyCredentialAdded()
        return
      }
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

export function useValidateCredential() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (exchangeName: string) => validateCredential(exchangeName),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CREDENTIALS_QUERY_KEY })
    },
  })
}
