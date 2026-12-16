import { currentLang } from '../i18n/core.ts'

/** Indonesian wording for the API's stable error codes. English keeps the
 *  server's own message, which is already written for people. */
const indonesian: Record<string, string> = {
  unauthenticated: 'Sesi kamu sudah berakhir. Silakan masuk lagi.',
  invalid_credentials: 'Email atau kata sandi tidak sesuai.',
  email_taken: 'Email ini sudah terdaftar. Silakan masuk.',
  weak_password: 'Gunakan 8–128 karakter dengan minimal satu huruf dan satu angka.',
  account_locked: 'Terlalu banyak percobaan masuk. Tunggu 15 menit lalu coba lagi.',
  no_password: 'Akun ini belum punya kata sandi.',
  demo_account: 'Ini akun demo bersama, jadi perubahan ini dinonaktifkan.',
  checkin_cooldown: 'Check-in hanya bisa sekali setiap 6 jam. Coba lagi nanti.',
  rate_limited: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
  request_in_progress: 'Permintaan lain sedang diproses. Coba lagi sebentar.',
  version_conflict: 'Data ini baru saja berubah. Muat ulang lalu coba lagi.',
  dependency_unavailable: 'Layanan sedang tidak tersedia. Coba lagi nanti.',
  policy_blocked: 'Tindakan ini tidak tersedia untuk akun ini.',
  forbidden: 'Kamu tidak punya akses untuk tindakan ini.',
  not_found: 'Data tidak ditemukan.',
  invalid_request: 'Ada isian yang belum sesuai. Periksa lalu coba lagi.',
  idempotency_conflict: 'Permintaan ini bentrok dengan permintaan sebelumnya. Coba lagi.',
}

export function localizedError(code: string, message: string) {
  if (currentLang() !== 'id') return message
  // Re-authentication prompts carry their own meaning; keep them specific.
  if (code === 'forbidden' && /password/i.test(message))
    return 'Konfirmasi kata sandimu terlebih dahulu.'
  return indonesian[code] ?? message
}

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

let csrf: Promise<string> | undefined
export function resetSession() {
  csrf = undefined
}

export async function api<T>(
  path: string,
  options: {
    method?: string
    body?: unknown
    signal?: AbortSignal
    public?: boolean
    key?: string
    receipt?: string
  } = {},
): Promise<T> {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json' })
  if (options.receipt) headers.set('X-Deletion-Receipt', options.receipt)
  if (options.body !== undefined)
    headers.set('Content-Type', 'application/json')
  if (!['GET', 'HEAD'].includes(method)) {
    headers.set('Idempotency-Key', options.key ?? crypto.randomUUID())
    if (!options.public) {
      csrf ??= api<{ token: string }>('/v1/auth/csrf')
        .then((v) => v.token)
        .catch((error) => {
          csrf = undefined
          throw error
        })
      headers.set('X-CSRF-Token', await csrf)
    }
  }
  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
    signal: options.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(30000)])
      : AbortSignal.timeout(30000),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    if (response.status === 403) resetSession()
    if (response.status === 401 && !options.public) {
      resetSession()
      window.dispatchEvent(new Event('lumify:unauthenticated'))
    }
    const code = error?.code ?? 'request_failed'
    throw new ApiError(
      response.status,
      code,
      localizedError(
        code,
        error?.message ??
          (currentLang() === 'id'
            ? `Server tidak dapat memproses permintaan ini (${response.status}).`
            : `The server could not complete this request (${response.status}).`),
      ),
    )
  }
  if (response.status === 204) return undefined as T
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error(
      'The API returned an unexpected response. Check the API proxy configuration.',
    )
  return response.json()
}

export async function list<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T[]> {
  const result: T[] = []
  let cursor: string | null = null
  const seen = new Set<string>()
  do {
    const url = new URL(path, window.location.origin)
    url.searchParams.set('limit', '100')
    if (cursor) url.searchParams.set('cursor', cursor)
    const page: { items: T[]; next_cursor: string | null } = await api(
      url.pathname + url.search,
      { signal },
    )
    result.push(...page.items)
    cursor = page.next_cursor
    if (cursor && seen.has(cursor))
      throw new Error('The server returned a repeated page. Please reload.')
    if (cursor) seen.add(cursor)
  } while (cursor)
  return result
}
