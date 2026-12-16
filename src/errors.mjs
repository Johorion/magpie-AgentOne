export const CODES = Object.freeze({
  UNAUTHORIZED: "unauthorized",
  DEVICE_EXPIRED: "device_code_expired",
  DEVICE_DENIED: "device_code_denied",
  LOCAL_NOT_FOUND: "local_token_not_found",
  BAD_TOKEN: "invalid_token",
  NETWORK: "network_error",
  UPSTREAM: "upstream_error",
})

export class AgentOneError extends Error {
  constructor(code, message, extra = {}) {
    super(message)
    this.name = "AgentOneError"
    this.code = code
    Object.assign(this, extra)
  }
}

export function errorBody(code, message, type = "invalid_request_error") {
  return { error: { message, type, code } }
}

export function errorResponse(code, message, status = 400, type = "invalid_request_error") {
  return new Response(JSON.stringify(errorBody(code, message, type)), {
    status,
    headers: { "content-type": "application/json" },
  })
}

export function upstreamMessage(payload, fallback = "") {
  if (payload && typeof payload === "object") {
    const err = payload.error
    if (typeof err === "string" && err.trim()) return err.trim()
    if (err && typeof err === "object") {
      const text = err.message ?? err.error_description ?? err.code
      if (typeof text === "string" && text.trim()) return text.trim()
    }
    for (const key of ["message", "error_description", "detail"]) {
      const text = payload[key]
      if (typeof text === "string" && text.trim()) return text.trim()
    }
  }
  return String(fallback || "").trim()
}

export function deviceTokenError(payload) {
  const code = typeof payload?.error === "string" ? payload.error : ""
  return code.trim()
}

const SIGN_IN_WORDS = /^(?:unauthorized|unauthenticated|session[_\s-]?(?:expired|invalid|not[_\s-]?found)|token[_\s-]?(?:expired|invalid|revoked)|invalid[_\s-]?(?:session|token)|login[_\s-]?required|not[_\s-]?logged[_\s-]?in)$/i
const SIGN_IN_TEXT = /登录(?:已)?失效|登录态?(?:已)?过期|未登录|请重新登录|会话(?:已)?(?:失效|过期)|(?:session|token|login|sign[-_ ]?in)[_\s-]*(?:expired|invalid|not[\s_-]?found|revoked)|(?:expired|invalid)[_\s-]*(?:session|token)|unauthorized[_\s-]*session/i

export function isSignInExpiredEvidence(payload, text = "") {
  const fields = []
  if (payload && typeof payload === "object") {
    const err = payload.error
    if (typeof err === "string") fields.push(err)
    else if (err && typeof err === "object") fields.push(err.code, err.message, err.type)
    fields.push(payload.code, payload.message, payload.error_description, payload.detail)
  }
  for (const field of fields) {
    if (typeof field === "string" && SIGN_IN_WORDS.test(field.trim())) return true
  }
  const message = fields.filter((field) => typeof field === "string").join(" ")
  return SIGN_IN_TEXT.test(message) || SIGN_IN_TEXT.test(String(text ?? ""))
}
