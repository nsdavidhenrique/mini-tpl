#!/usr/bin/env node

import { renderToFile } from "./engine.js"
import * as log         from "./core/log.js"

function printUsage(){
    console.log(`
Usage:
    templater [options] <template> <context>

Options:
    -o, --output <file>     Output file
    -s, --strict            Stop on first error
    -q, --quiet             Do not log errors
    -h, --help              Show this help
`)
}

function parseArgs(argv){
    const args = {
        template: null,
        context: null,
        output: null,
        strict: false
    }

    for(let i = 0; i < argv.length; i++){
        const arg = argv[i]

        switch(arg){
            case "-h":
            case "--help":
                printUsage()
                process.exit(0)
                break

            case "-s":
            case "--strict":
                args.strict = true
                break

            case "-q":
            case "--quiet":
                args.quiet = true
                break

            case "-o":
            case "--output":
                args.output = argv[++i]
                break

            default:
                if(!args.template) args.template = arg
                else if(!args.context) args.context = arg
                else{
                    log.printLog(log.error(`Unknown argument: ${arg}`))
                    process.exit(1)
                }
        }
    }

    return args
}

async function main(){
    const args = parseArgs(process.argv.slice(2))
    args.output = args.output ?? "a.out"

    if(!args.template){
        printUsage()
        process.exit(1)
    }

    const result = await renderToFile(
        args.template,
        args.context,
        args.output,
        { strict: args.strict, quiet: args.quiet }
    )

    if(result.errors > 0)
        for(const error of result.errors) log.printLog(error)

    if(result.success){
        log.printLog(log.info(`${args.output} generated`))
    } else{
        log.printLog(log.error(`${args.output} generation failed!`))
        process.exit(1)
    }
}

main()
