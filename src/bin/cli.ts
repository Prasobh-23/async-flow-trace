import { spawn } from 'node:child_process'
import * as fs from 'node:fs'

const args = process.argv.slice(2)

let minDuration = 50
let traceOutput: string | undefined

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
    } else {
        filteredArgs.push(arg)
    }
}

if (filteredArgs[0] === 'async') filteredArgs.shift()

const separatorIndex = filteredArgs.indexOf('--')

if (separatorIndex === -1) {
    console.error('Usage: aft async [-o <trace-file>] [--min=<ms>] -- <command>')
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
    shell: true,
    env: {
        ...process.env,
        NODE_OPTIONS: newNodeOptions,
        ASYNC_TRACE_MIN: String(minDuration),
        ...(traceOutput ? { ASYNC_TRACE_OUTPUT: traceOutput } : {})
    }
})

process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))
