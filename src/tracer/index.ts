import { createHook } from './hooks'
import { printTree } from './formatter'
import { log } from '../utils/logger'


let hook: ReturnType<typeof createHook> | null = null

export function start() {
    if (hook) return

    hook = createHook()
    hook.enable()

    log('[async-flow-trace] Tracing started...')

    process.on('exit', () => {
        if (process.env.ASYNC_TRACE_LIVE !== '1') printTree()
    })
}

export function stop() {
    if (!hook) return

    hook.disable()
    hook = null

    log('[async-flow-trace] Tracing stopped.\n')
}
