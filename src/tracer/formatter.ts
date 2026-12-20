import { getAllNodes } from './store'
import * as fs from 'fs'

const IGNORED_TYPES = new Set([
    'TTYWRAP',
    'SIGNALWRAP',
    'TickObject'
])

const SLOW_THRESHOLD = Number(process.env.ASYNC_TRACE_MIN || 50)
const outputFd = process.env.ASYNC_TRACE_OUTPUT
    ? fs.openSync(process.env.ASYNC_TRACE_OUTPUT, 'a')
    : 1

function log(message: string) {
    fs.writeSync(outputFd, message + '\n')
}

export function printTree() {
    const nodes = getAllNodes()

    const roots: number[] = []

    for (const [id, node] of nodes) {
        const parent = node.parentId ? nodes.get(node.parentId) : null

        const isRoot = !parent || IGNORED_TYPES.has(parent.type)

        if (isRoot && !IGNORED_TYPES.has(node.type)) {
            roots.push(id)
        }
    }

    const visited = new Set<number>()

    function printNode(id: number, indent: string) {
        if (visited.has(id)) return
        visited.add(id)

        const node = nodes.get(id)
        if (!node) return

        const isIgnored = IGNORED_TYPES.has(node.type)

        if (!isIgnored) {
            const duration =
                node.startTime && node.endTime
                    ? node.endTime - node.startTime
                    : node.startTime
                        ? Date.now() - node.startTime
                        : null

            let label = node.type

            if (duration !== null) {
                const safeDuration = Math.max(duration, 1)

                const isSlow = safeDuration >= SLOW_THRESHOLD

                label = `${node.type} (${safeDuration}ms)${isSlow ? ' ⚠' : ''}`
            }
            
            log(`${indent}${label}`)
            if (node.source) log(`${indent}  at ${node.source.replace(/^at /, '')}`)

            indent += '  '
        }

        for (const childId of node.children) {
            printNode(childId, indent)
        }
    }

    log('\n🌳 Async Tree:\n')

    for (const root of roots) {
        if (!visited.has(root)) {
            printNode(root, '')
        }
    }
}
