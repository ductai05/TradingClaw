import axios, {
  AxiosHeaders,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { normalizeApiError } from './api-errors'

export type ApiAuthTokenProvider = () =>
  | string
  | null
  | undefined
  | Promise<string | null | undefined>

export type ApiAuthReadyProvider = () => boolean

export interface ApiUnauthorizedContext {
  config?: AxiosRequestConfig
  status?: number
  hadAuthorization: boolean
  authWasReady: boolean
  isRetry: boolean
}

export interface ApiUnauthorizedDecision {
  retry: boolean
  token?: string | null
}

export type ApiUnauthorizedHandler = (
  context: ApiUnauthorizedContext,
) => void | ApiUnauthorizedDecision | Promise<void | ApiUnauthorizedDecision>

export const AUTH_TOKEN_READY_TIMEOUT_MS = 3000

type AuthAwareRequestConfig = InternalAxiosRequestConfig & {
  __authRetry?: boolean
  __authWasReady?: boolean
  __authHadAuthorization?: boolean
}

let authTokenProvider: ApiAuthTokenProvider | null = null
let authReadyProvider: ApiAuthReadyProvider | null = null
let unauthorizedHandler: ApiUnauthorizedHandler | null = null
let unauthorizedRecoveryPromise: Promise<void | ApiUnauthorizedDecision> | null = null
const authReadyWaiters = new Set<() => void>()

export function setApiAuthTokenProvider(provider: ApiAuthTokenProvider | null) {
  authTokenProvider = provider
}

export function setApiAuthReadyProvider(provider: ApiAuthReadyProvider | null) {
  authReadyProvider = provider
  if (!provider || isAuthReady()) notifyApiAuthReady()
}

export function setApiUnauthorizedHandler(handler: ApiUnauthorizedHandler | null) {
  unauthorizedHandler = handler
  unauthorizedRecoveryPromise = null
}

export function notifyApiAuthReady() {
  const waiters = [...authReadyWaiters]
  authReadyWaiters.clear()
  waiters.forEach((resolve) => resolve())
}

async function getAuthToken() {
  if (!authTokenProvider) return null
  const token = await authTokenProvider()
  return token?.trim() || null
}

function isAuthReady() {
  return authReadyProvider ? authReadyProvider() : true
}

function waitForAuthReady(timeoutMs = AUTH_TOKEN_READY_TIMEOUT_MS) {
  if (isAuthReady()) return Promise.resolve()

  return new Promise<void>((resolve) => {
    const resolveOnce = () => {
      clearTimeout(timeoutId)
      authReadyWaiters.delete(resolveOnce)
      resolve()
    }

    const timeoutId = setTimeout(resolveOnce, timeoutMs)
    authReadyWaiters.add(resolveOnce)
  })
}

function requiredApiBaseUrl() {
  const value = import.meta.env.VITE_API_URL?.trim()
  if (!value) {
    throw new Error("VITE_API_URL is required for frontend API calls.")
  }
  return value
}

export const apiClient = axios.create({
  baseURL: requiredApiBaseUrl(),
  timeout: 30000,
})

apiClient.interceptors.request.use(async (config) => {
  const authConfig = config as AuthAwareRequestConfig
  if (authConfig.__authRetry && authConfig.headers.Authorization) {
    authConfig.__authWasReady = true
    authConfig.__authHadAuthorization = true
    return authConfig
  }

  const wasReady = isAuthReady()
  let token = await getAuthToken()

  if (!token && !wasReady) {
    await waitForAuthReady()
    token = await getAuthToken()
  }

  authConfig.__authWasReady = wasReady || isAuthReady()
  if (token) {
    authConfig.headers.Authorization = `Bearer ${token}`
    authConfig.__authHadAuthorization = true
  } else {
    authConfig.__authHadAuthorization = false
  }
  return authConfig
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = normalizeApiError(error)
    const config = axios.isAxiosError(error)
      ? (error.config as AuthAwareRequestConfig | undefined)
      : undefined
    const isAuthFailure = normalized.code === 'unauthorized' || normalized.code === 'forbidden'

    if (isAuthFailure && config) {
      const token = await getRetryToken(config, normalized.status)
      if (token && !config.__authRetry) {
        return retryWithToken(config, token)
      }
    }

    return Promise.reject(normalized)
  },
)

async function getRetryToken(config: AuthAwareRequestConfig, status?: number) {
  if (config.__authRetry) {
    await runUnauthorizedHandler({
      config,
      status,
      hadAuthorization: Boolean(config.__authHadAuthorization),
      authWasReady: Boolean(config.__authWasReady),
      isRetry: true,
    })
    return null
  }

  if (!config.__authHadAuthorization) {
    if (!isAuthReady()) {
      await waitForAuthReady()
    }

    const restoredToken = await getAuthToken()
    if (restoredToken) return restoredToken
  }

  if (!unauthorizedHandler) return null

  const decision = await runUnauthorizedHandler({
    config,
    status,
    hadAuthorization: Boolean(config.__authHadAuthorization),
    authWasReady: Boolean(config.__authWasReady),
    isRetry: false,
  })
  return decision?.retry ? decision.token?.trim() || null : null
}

function runUnauthorizedHandler(context: ApiUnauthorizedContext) {
  if (!unauthorizedHandler) return Promise.resolve(undefined)

  if (!unauthorizedRecoveryPromise) {
    unauthorizedRecoveryPromise = Promise.resolve(unauthorizedHandler(context)).finally(() => {
      unauthorizedRecoveryPromise = null
    })
  }

  return unauthorizedRecoveryPromise
}

function retryWithToken(config: AuthAwareRequestConfig, token: string) {
  const headers = AxiosHeaders.from(config.headers)
  headers.set("Authorization", `Bearer ${token}`)

  const retryConfig: AuthAwareRequestConfig = {
    ...config,
    headers,
    __authRetry: true,
    __authHadAuthorization: true,
    __authWasReady: true,
  }

  return apiClient.request(retryConfig)
}

export const api = {
  async request<T>(config: AxiosRequestConfig) {
    const response = await apiClient.request<T>(config)
    return response.data
  },
  async get<T>(url: string, config?: AxiosRequestConfig) {
    const response = await apiClient.get<T>(url, config)
    return response.data
  },
  async post<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.post<T>(url, body, config)
    return response.data
  },
  async put<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.put<T>(url, body, config)
    return response.data
  },
  async patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.patch<T>(url, body, config)
    return response.data
  },
  async delete<T>(url: string, config?: AxiosRequestConfig) {
    const response = await apiClient.delete<T>(url, config)
    return response.data
  },
}
