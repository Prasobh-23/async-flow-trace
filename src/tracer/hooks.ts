import * as asyncHooks from 'node:async_hooks'
import { addNode, getNode } from './store'
import { AsyncNode } from './types'

export function createHook() {
    return asyncHooks.createHook({
        init(asyncId, type, triggerAsyncId) {
            const node: AsyncNode = {
                id: asyncId,
                parentId: triggerAsyncId || null,
                type,
                startTime: Date.now(),
                children: []
            }

            addNode(node)

            const parent = getNode(triggerAsyncId)
            if (parent) {
                parent.children.push(asyncId)
            }
        },

        after(asyncId) {
            const node = getNode(asyncId)
            if (node) {
                node.endTime = Date.now()
            }
        },

        destroy(asyncId) {
            // do nothing for now
        }
    })
}