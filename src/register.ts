import { start } from './tracer'
import { startMemoryTrace } from './tracer/memory'

if (process.env.ASYNC_TRACE_MODE === 'memory') {
    startMemoryTrace()
} else {
    start()
}
