import * as fs from 'fs'

export function log(message: string) {
    fs.writeSync(1, message + '\n')
}