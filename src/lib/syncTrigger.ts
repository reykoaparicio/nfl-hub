type SyncHandler = (uid: string) => void

let handler: SyncHandler | null = null
let suppressing = false

export function registerCloudPushHandler(fn: SyncHandler) {
  handler = fn
}

export function withSuppressedCloudPush(fn: () => void) {
  suppressing = true
  try {
    fn()
  } finally {
    suppressing = false
  }
}

export function notifyUserDataChanged(uid: string | null | undefined) {
  if (!uid || uid === 'guest' || suppressing || !handler) return
  handler(uid)
}
