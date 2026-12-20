import { spawn } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'

const args = process.argv.slice(2)

let minDuration = 50
let traceOutput: string | undefined
let snapshotOutput: string | undefined
let snapshotIntervalMs = 0
let intervalMs = 1000
let live = false

const filteredArgs: string[] = []

for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg.startsWith('--min=')) {
        minDuration = Number(arg.split('=')[1])
    } else if (arg === '-o' || arg === '--output') {
        traceOutput = args[++i]
        if (!traceOutput) {
            console.error(`Missing path after ${arg}`)
            process.exit(1)
        }
    } else if (arg.startsWith('--output=')) {
        traceOutput = arg.slice('--output='.length)
    } else if (arg === '--snapshot') {
        const nextArg = args[i + 1]
        if (nextArg && nextArg !== '--' && !nextArg.startsWith('-')) {
            snapshotOutput = args[++i]
        } else {
            const snapshotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'async-flow-trace-'))
            snapshotOutput = path.join(snapshotDir, 'heap.heapsnapshot')
        }
    } else if (arg.startsWith('--snapshot=')) {
        snapshotOutput = arg.slice('--snapshot='.length)
    } else if (arg.startsWith('--interval=')) {
        intervalMs = Number(arg.slice('--interval='.length))
    } else if (arg.startsWith('--snapshot-interval=')) {
        snapshotIntervalMs = Number(arg.slice('--snapshot-interval='.length))
    } else if (arg === '--live') {
        live = true
    } else {
        filteredArgs.push(arg)
    }
}

let mode = 'async'
if (filteredArgs[0] === 'async' || filteredArgs[0] === 'memory') {
    mode = filteredArgs.shift()!
}

const separatorIndex = filteredArgs.indexOf('--')

if (separatorIndex === -1) {
    console.error('Usage: aft async [-o <trace-file>] [--min=<ms>] -- <command>\n       aft memory [-o <memory-log>] [--interval=<ms>] [--snapshot=<file>] -- <command>')
    process.exit(1)
}

const command = filteredArgs[separatorIndex + 1]
const commandArgs = filteredArgs.slice(separatorIndex + 2)

if (!command) {
    console.error('No command provided.')
    process.exit(1)
}

const existingNodeOptions = process.env.NODE_OPTIONS || ''

if (traceOutput) {
    try {
        fs.writeFileSync(traceOutput, '')
    } catch (error) {
        console.error(`Cannot write trace output to ${traceOutput}:`, error)
        process.exit(1)
    }
}

const newNodeOptions = `${existingNodeOptions} --require ${require.resolve('../register')}`

const child = spawn(command, commandArgs, {
    stdio: 'inherit',
    shell: false,
    env: {
        ...process.env,
        NODE_OPTIONS: newNodeOptions,
        ASYNC_TRACE_MIN: String(minDuration),
        ASYNC_TRACE_MODE: mode,
        ASYNC_TRACE_LIVE: live ? '1' : '0',
        ASYNC_TRACE_INTERVAL: String(intervalMs),
        ASYNC_TRACE_SNAPSHOT_INTERVAL: String(snapshotIntervalMs),
        ...(snapshotOutput ? { ASYNC_TRACE_SNAPSHOT: snapshotOutput } : {}),
        ...(traceOutput ? { ASYNC_TRACE_OUTPUT: traceOutput } : {})
    }
})

process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
