export type AsyncNode = {
    id: number
    parentId: number | null
    type: string
    source?: string
    startTime?: number
    endTime?: number
    callbackStartedAt?: number
    callbackName?: string
    callbackDurationMs?: number
    callbackCount?: number
    children: number[]
}
