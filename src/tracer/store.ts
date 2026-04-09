import { AsyncNode } from './types'

const store = new Map<number, AsyncNode>()

export function addNode(node: AsyncNode) {
    store.set(node.id, node)
}

export function getNode(id: number) {
    return store.get(id)
}

export function removeNode(id: number) {
    store.delete(id)
}

export function getAllNodes() {
    return store
}