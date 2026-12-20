import * as asyncHooks from 'node:async_hooks'
import { addNode, getNode } from './store'
import { AsyncNode } from './types'

export function createHook() {
    return asyncHooks.createHook({
        init(asyncId, type, triggerAsyncId) {
            const source = new Error().stack
                ?.split('\n')
                .slice(2)
                .map((line) => line.trim())
                .find((line) =>
                    !line.includes('node:') &&
                    !line.includes('(<anonymous>)') &&
                    !line.includes('/src/tracer/hooks') &&
                    !line.includes('/dist/src/tracer/hooks')
                )

            const node: AsyncNode = {
                id: asyncId,
                parentId: triggerAsyncId || null,
                type,
                startTime: Date.now(),
                children: [],
                source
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
