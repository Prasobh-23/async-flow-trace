export type AsyncNode = {
    id: number
    parentId: number | null
    type: string
    startTime?: number
    endTime?: number
    children: number[]
}