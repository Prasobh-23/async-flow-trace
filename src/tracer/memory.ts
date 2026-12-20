import * as fs from 'node:fs'
import * as v8 from 'node:v8'

const outputFd = process.env.ASYNC_TRACE_OUTPUT
    ? fs.openSync(process.env.ASYNC_TRACE_OUTPUT, 'a')
    : 1
const intervalMs = Math.max(100, Number(process.env.ASYNC_TRACE_INTERVAL || 1000))
const snapshotIntervalMs = Number(process.env.ASYNC_TRACE_SNAPSHOT_INTERVAL || 0)
let lastHeapUsed = 0
let snapshotCount = 0

function sample(label: string) {
    const memory = process.memoryUsage()
    const heapUsedMb = memory.heapUsed / 1024 / 1024
    const heapTotalMb = memory.heapTotal / 1024 / 1024
    const rssMb = memory.rss / 1024 / 1024
    const growth = lastHeapUsed ? `, change ${((memory.heapUsed - lastHeapUsed) / 1024 / 1024).toFixed(1)} MB` : ''
    lastHeapUsed = memory.heapUsed
    fs.writeSync(outputFd, `${new Date().toISOString()} ${label}: heap ${heapUsedMb.toFixed(1)} / ${heapTotalMb.toFixed(1)} MB, RSS ${rssMb.toFixed(1)} MB${growth}\n`)
}

export function startMemoryTrace() {
    sample('start')
    const timer = setInterval(() => sample('sample'), intervalMs)
    timer.unref()
    const snapshotTimer = snapshotIntervalMs > 0
        ? setInterval(() => writeSnapshot(true), snapshotIntervalMs)
        : undefined
    snapshotTimer?.unref()

    process.on('exit', () => {
        clearInterval(timer)
        if (snapshotTimer) clearInterval(snapshotTimer)
        sample('exit')
        writeSnapshot(false)
    })
}

function writeSnapshot(numbered: boolean) {
    const snapshotPath = process.env.ASYNC_TRACE_SNAPSHOT
    if (!snapshotPath) return

    let path = snapshotPath
    if (numbered) {
        snapshotCount++
        path = snapshotPath.replace(/\.heapsnapshot$/, '') + `-${snapshotCount}.heapsnapshot`
    }
    const savedPath = v8.writeHeapSnapshot(path)
    fs.writeSync(outputFd, `Heap snapshot saved: ${savedPath}\n`)
}
