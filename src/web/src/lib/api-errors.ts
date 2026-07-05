import axios, { type AxiosError } from 'axios'

export type ApiErrorCode =
  | 'network_error'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'validation_error'
  | 'server_error'
  | 'unknown_error'

export interface ApiErrorDetails {
  code: ApiErrorCode
  message: string
  status?: number
  retryable: boolean
  /** Raw response body, preserved so callers can read structured details (e.g. a 409 RISK_ALERT). */
  payload?: unknown
}

export class NormalizedApiError extends Error implements ApiErrorDetails {
  code: ApiErrorCode
  status?: number
  retryable: boolean
  payload?: unknown

  constructor(details: ApiErrorDetails) {
    super(details.message)
    this.name = 'NormalizedApiError'
    this.code = details.code
    this.status = details.status
    this.retryable = details.retryable
    this.payload = details.payload
  }
}

function messageFromDetail(data: unknown, fallback: string) {
  if (!data || typeof data !== 'object') return fallback
  const dataObj = data as Record<string, unknown>
  if (typeof dataObj.message === 'string') return dataObj.message
  const detail = dataObj.detail
  if (typeof detail === 'string') return detail
  if (detail && typeof detail === 'object') {
    const message = (detail as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return fallback
}

function detailsForStatus(status: number, data: unknown): ApiErrorDetails {
  if (status === 401) {
    return {
      code: 'unauthorized',
      message: 'Authentication is required for this backend request.',
      status,
      retryable: false,
    }
  }
  if (status === 403) {
    return {
      code: 'forbidden',
      message: 'You do not have permission to access this backend resource.',
      status,
      retryable: false,
    }
  }
  if (status === 404) {
    return {
      code: 'not_found',
      message: messageFromDetail(data, 'The requested backend resource was not found.'),
      status,
      retryable: false,
    }
  }
  if (status === 400 || status === 422) {
    return {
      code: 'validation_error',
      message: messageFromDetail(data, 'The backend rejected the request values.'),
      status,
      retryable: false,
    }
  }
  if (status === 501) {
    return {
      code: 'server_error',
      message: messageFromDetail(data, 'This backend operation is not implemented.'),
      status,
      retryable: false,
    }
  }
  if (status >= 500) {
    return {
      code: 'server_error',
      message: messageFromDetail(data, 'The backend service is unavailable.'),
      status,
      retryable: true,
    }
  }
  return {
    code: 'unknown_error',
    message: messageFromDetail(data, 'The backend request failed.'),
    status,
    retryable: false,
  }
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof NormalizedApiError) return error

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError
    if (axiosError.code === 'ECONNABORTED') {
      return new NormalizedApiError({
        code: 'timeout',
        message: 'The backend request timed out.',
        retryable: true,
      })
    }
    if (axiosError.response) {
      return new NormalizedApiError({
        ...detailsForStatus(axiosError.response.status, axiosError.response.data),
        payload: axiosError.response.data,
      })
    }
    return new NormalizedApiError({
      code: 'network_error',
      message: 'The backend is unreachable.',
      retryable: true,
    })
  }

  return new NormalizedApiError({
    code: 'unknown_error',
    message: 'The request failed.',
    retryable: false,
  })
}

export function isApiError(error: unknown): error is NormalizedApiError {
  return error instanceof NormalizedApiError
}
