import { getAllNodes } from './store'
import * as fs from 'fs'

const IGNORED_TYPES = new Set([
    'TTYWRAP',
    'SIGNALWRAP',
    'PIPEWRAP',
    'WRITEWRAP',
    'TickObject'
])

const SLOW_THRESHOLD = Number(process.env.ASYNC_TRACE_MIN || 50)
const outputFd = process.env.ASYNC_TRACE_OUTPUT
    ? fs.openSync(process.env.ASYNC_TRACE_OUTPUT, 'a')
    : 1

function log(message: string) {
    fs.writeSync(outputFd, message + '\n')
}

function formatSource(source?: string) {
    return source ? source.replace(/^at /, '') : 'source unavailable'
}

export function reportCallback(node: { type: string; source?: string; callbackName?: string }, durationMs: number) {
    if (IGNORED_TYPES.has(node.type)) return
    const slow = durationMs >= SLOW_THRESHOLD ? ' [slow]' : ''
    const callback = node.callbackName ? ` ${node.callbackName}` : ''
    log(`[+${process.uptime().toFixed(1)}s] ${node.type} callback${callback} ${durationMs.toFixed(2)}ms${slow} — scheduled at ${formatSource(node.source)}`)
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
            const lifetime =
                node.startTime && node.endTime
                    ? node.endTime - node.startTime
                    : node.startTime
                        ? Date.now() - node.startTime
                        : null

            let label = node.type

            if (node.callbackDurationMs !== undefined) {
                const callback = node.callbackDurationMs.toFixed(2)
                const isSlow = node.callbackDurationMs >= SLOW_THRESHOLD
                const runs = node.callbackCount && node.callbackCount > 1 ? ` across ${node.callbackCount} callbacks` : ''
                const callbackName = node.callbackName ? ` ${node.callbackName}` : ''
                label = `${node.type}${callbackName} (callback ${callback}ms${runs}${lifetime === null ? '' : `; lifetime ${lifetime}ms`})${isSlow ? ' ⚠' : ''}`
            } else if (lifetime !== null) {
                label = `${node.type} (lifetime ${lifetime}ms)`
            }
            
            log(`${indent}${label}`)
            if (node.source) log(`${indent}  at ${formatSource(node.source)}`)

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
