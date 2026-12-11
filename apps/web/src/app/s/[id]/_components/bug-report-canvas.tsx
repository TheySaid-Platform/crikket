import { reportNonFatalError } from "@crikket/shared/lib/errors"
import { InteractiveImageViewer } from "@crikket/ui/components/interactive-image-viewer"
import type { PlaybackHandle } from "@crikket/ui/components/replay-player"
import { FileText } from "lucide-react"
import {
  forwardRef,
  type Ref,
  type SyntheticEvent,
  useCallback,
  useRef,
} from "react"
import { ReplayAttachment } from "./replay-attachment"
import { useStableAttachmentUrl } from "./stable-attachment-url"
import type { SharedBugReport } from "./types"

interface BugReportCanvasProps {
  data: SharedBugReport
  onTimeUpdate?: (currentTimeMs: number) => void
  compact?: boolean
}

function getMetadataDurationMs(metadata: unknown): number | null {
  if (!metadata || typeof metadata !== "object") {
    return null
  }

  const durationMs = (metadata as { durationMs?: unknown }).durationMs
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs)) {
    return null
  }

  return Math.max(0, Math.floor(durationMs))
}

export const BugReportCanvas = forwardRef<PlaybackHandle, BugReportCanvasProps>(
  ({ data, onTimeUpdate, compact = false }, ref) => {
    const showVideo =
      data.attachmentType === "video" && Boolean(data.attachmentUrl)
    const showImage =
      data.attachmentType === "screenshot" && Boolean(data.attachmentUrl)
    const showReplay =
      data.attachmentType === "replay" && Boolean(data.attachmentUrl)
    const attachmentUrl = useStableAttachmentUrl(data.attachmentUrl)
    const metadataDurationMs = getMetadataDurationMs(data.metadata)
    const isPrimingDurationRef = useRef(false)

    const handleLoadedMetadata = useCallback(
      (event: SyntheticEvent<HTMLVideoElement>) => {
        const player = event.currentTarget
        if (isPrimingDurationRef.current) {
          return
        }

        if (
          !(typeof metadataDurationMs === "number" && metadataDurationMs > 0)
        ) {
          return
        }

        if (Number.isFinite(player.duration) && player.duration > 0) {
          return
        }

        const durationSeconds = metadataDurationMs / 1000
        const safeSeekTargetSeconds = Math.max(0, durationSeconds - 0.001)
        if (safeSeekTargetSeconds <= 0) {
          return
        }

        isPrimingDurationRef.current = true
        const originalTime = player.currentTime
        const wasPaused = player.paused

        const restorePosition = () => {
          const maxDurationSeconds =
            Number.isFinite(player.duration) && player.duration > 0
              ? player.duration
              : durationSeconds
          player.currentTime = Math.min(originalTime, maxDurationSeconds)
          isPrimingDurationRef.current = false

          if (wasPaused) {
            return
          }

          player.play().catch((error: unknown) => {
            reportNonFatalError(
              "Failed to restore playback state after metadata-duration sync",
              error
            )
          })
        }

        player.addEventListener(
          "seeked",
          () => {
            restorePosition()
          },
          { once: true }
        )

        try {
          player.currentTime = safeSeekTargetSeconds
        } catch {
          isPrimingDurationRef.current = false
        }
      },
      [metadataDurationMs]
    )

    return (
      <div
        className={
          compact
            ? "relative flex items-center justify-center overflow-hidden bg-muted/20 p-0"
            : "relative flex flex-1 items-center justify-center overflow-hidden bg-muted/20 p-4 md:p-8"
        }
      >
        <div
          className={
            compact
              ? "relative flex w-full items-center justify-center"
              : "relative flex h-full w-full max-w-7xl items-center justify-center"
          }
        >
          {showVideo ? (
            // biome-ignore lint/a11y/useMediaCaption: uploaded bug recordings do not have caption tracks yet
            <video
              className={
                compact
                  ? "h-auto w-full bg-black object-contain outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  : "max-h-full max-w-full rounded-lg bg-black object-contain shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              }
              controls
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={(event) => {
                if (isPrimingDurationRef.current) {
                  return
                }
                onTimeUpdate?.(event.currentTarget.currentTime * 1000)
              }}
              preload="metadata"
              // A video element is a PlaybackHandle.
              ref={ref as Ref<HTMLVideoElement>}
              src={attachmentUrl}
            />
          ) : showReplay ? (
            <ReplayAttachment
              compact={compact}
              onTimeUpdate={onTimeUpdate}
              ref={ref}
              reportId={data.id}
            />
          ) : showImage ? (
            <InteractiveImageViewer
              alt={data.title ?? "Bug report attachment"}
              compact={compact}
              src={attachmentUrl ?? ""}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-background/50 p-8 text-muted-foreground">
              <FileText className="h-8 w-8 opacity-50" />
              <p className="text-sm">No visual attachment available</p>
            </div>
          )}
        </div>
      </div>
    )
  }
)

BugReportCanvas.displayName = "BugReportCanvas"
