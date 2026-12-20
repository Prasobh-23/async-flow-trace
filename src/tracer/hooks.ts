import * as asyncHooks from 'node:async_hooks'
import { performance } from 'node:perf_hooks'
import { addNode, getNode } from './store'
import { AsyncNode } from './types'
import { reportCallback } from './formatter'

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

        before(asyncId) {
            const node = getNode(asyncId)
            if (!node) return

            node.callbackStartedAt = performance.now()
            const resource = asyncHooks.executionAsyncResource() as Record<string, unknown>
            for (const key of ['_onTimeout', '_onImmediate', 'callback', '_callback']) {
                const callback = resource[key]
                if (typeof callback === 'function') {
                    node.callbackName = callback.name || undefined
                    break
                }
            }
        },

        after(asyncId) {
            const node = getNode(asyncId)
            if (!node) return

            node.endTime = Date.now()
            if (node.callbackStartedAt === undefined) return

            const duration = performance.now() - node.callbackStartedAt
            node.callbackStartedAt = undefined
            node.callbackDurationMs = (node.callbackDurationMs || 0) + duration
            node.callbackCount = (node.callbackCount || 0) + 1
            if (process.env.ASYNC_TRACE_LIVE === '1') reportCallback(node, duration)
        },

        destroy(asyncId) {
            // do nothing for now
        }
    })
}
