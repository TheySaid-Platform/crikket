import { useState } from "react"

function withoutQuery(url: string): string {
  const queryStart = url.indexOf("?")
  return queryStart === -1 ? url : url.slice(0, queryStart)
}

/** Whether two signed URLs point at the same stored file. */
export function isSameStoredFile(
  current: string | undefined,
  next: string | undefined
): boolean {
  if (current === undefined || next === undefined) {
    return current === next
  }
  return withoutQuery(current) === withoutQuery(next)
}

/**
 * Every fetch of a report signs its attachment URL again. A new src makes a
 * video reload from 0:00, so the URL only changes when the file does.
 */
export function useStableAttachmentUrl(
  url: string | null | undefined
): string | undefined {
  const nextUrl = url ?? undefined
  const [stableUrl, setStableUrl] = useState(nextUrl)
  if (!isSameStoredFile(stableUrl, nextUrl)) {
    setStableUrl(nextUrl)
    return nextUrl
  }
  return stableUrl
}
