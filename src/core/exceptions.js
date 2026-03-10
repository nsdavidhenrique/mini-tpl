function fatal(name, message, cut) {
    const err = new Error(message);
    err.name = name;
    Error.captureStackTrace(err, cut);
    throw err
}

export function assert(cond, message = "assertion failed"){
    if(!cond) fatal("Assertion failed", message, assert)
}

export function TODO(message = "todo"){
    fatal("TODO", message, TODO)
}

export function UNREACHABLE(message = "UNREACHABLE"){
    fatal("UNREACHABLE", message, UNREACHABLE)
}

