export const LogLevel = Object.freeze({
    INFO:    "INFO",
    WARNING: "WARNING",
    ERROR:   "ERROR"
})

function createLog(level, message, meta = {}){ return { level, message, ...meta } }

export function info(message, meta){ return createLog(LogLevel.INFO, message, meta) }

export function warning(message, meta){ return createLog(LogLevel.WARNING, message, meta) }

export function error(message, meta){ return createLog(LogLevel.ERROR, message, meta) }

export function errorAt(file, loc, message){ return error(message, { file, loc }) }

export function warningAt(file, loc, message){ return warning(message, { file, loc }) }

const COLOR_RED    = '\x1b[31m'
const COLOR_YELLOW = '\x1b[33m'
const COLOR_RESET  = '\x1b[0m'

export function printLog(log) {
    let location = ""

    if (log.file) {
        location = `${log.file}:`

        if(log.loc) location += `${log.loc.line}:${log.loc.column} `
        else        location += ` `
    }

    if (log.level === "ERROR") {
        console.log(`${COLOR_RED}[${log.level}]${COLOR_RESET} ${location}${log.message}`)
    } 
    else if (log.level === "WARNING") {
        console.log(`${COLOR_YELLOW}[${log.level}]${COLOR_RESET} ${location}${log.message}`)
    } 
    else {
        console.log(`[${log.level}] ${location}${log.message}`)
    }
}
