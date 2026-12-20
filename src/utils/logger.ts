import * as fs from 'fs'

const outputFd = process.env.ASYNC_TRACE_OUTPUT
    ? fs.openSync(process.env.ASYNC_TRACE_OUTPUT, 'a')
    : 1

export function log(message: string) {
    fs.writeSync(outputFd, message + '\n')
}
