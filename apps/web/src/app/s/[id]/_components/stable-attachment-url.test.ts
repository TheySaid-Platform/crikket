import { describe, expect, it } from "bun:test"
import { isSameStoredFile } from "./stable-attachment-url"

const file =
  "https://storage.googleapis.com/crikket/bug-reports/8IbzyL5TlLM6/capture/video.webm"

describe("isSameStoredFile", () => {
  it("treats the same file signed at another time as the same", () => {
    expect(
      isSameStoredFile(
        `${file}?X-Amz-Date=20261211T002117Z&X-Amz-Signature=aaa`,
        `${file}?X-Amz-Date=20261211T002123Z&X-Amz-Signature=bbb`
      )
    ).toBe(true)
  })

  it("treats another file as different", () => {
    expect(
      isSameStoredFile(
        `${file}?X-Amz-Signature=aaa`,
        `${file.replace("8IbzyL5TlLM6", "o8iR7wZt8HAG")}?X-Amz-Signature=aaa`
      )
    ).toBe(false)
  })

  it("compares public URLs without a query", () => {
    expect(isSameStoredFile(file, file)).toBe(true)
  })

  it("treats a URL that appears or goes away as a change", () => {
    expect(isSameStoredFile(undefined, file)).toBe(false)
    expect(isSameStoredFile(file, undefined)).toBe(false)
    expect(isSameStoredFile(undefined, undefined)).toBe(true)
  })
})
