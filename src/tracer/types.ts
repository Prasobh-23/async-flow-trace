export type AsyncNode = {
    id: number
    parentId: number | null
    type: string
    source?: string
    startTime?: number
    endTime?: number
    children: number[]
}
