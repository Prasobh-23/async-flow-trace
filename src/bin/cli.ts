import { spawn } from 'node:child_process'

const args = process.argv.slice(2)

let minDuration = 50

const filteredArgs: string[] = []

for (const arg of args) {
    if (arg.startsWith('--min=')) {
        minDuration = Number(arg.split('=')[1])
    } else {
        filteredArgs.push(arg)
    }
}

const separatorIndex = filteredArgs.indexOf('--')

if (separatorIndex === -1) {
    console.error('Usage: async-flow-trace -- <command>')
    process.exit(1)
}

const command = filteredArgs[separatorIndex + 1]
const commandArgs = filteredArgs.slice(separatorIndex + 2)

if (!command) {
    console.error('No command provided.')
    process.exit(1)
}

const existingNodeOptions = process.env.NODE_OPTIONS || ''

const newNodeOptions = `${existingNodeOptions} --require ${require.resolve('../register')}`

const child = spawn(command, commandArgs, {
    stdio: 'inherit',
    shell: true,
    env: {
        ...process.env,
        NODE_OPTIONS: newNodeOptions,
        ASYNC_TRACE_MIN: String(minDuration)
    }
})

process.on('SIGINT', () => child.kill('SIGINT'))
process.on('SIGTERM', () => child.kill('SIGTERM'))