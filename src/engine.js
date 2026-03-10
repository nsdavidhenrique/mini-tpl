import * as fs       from 'node:fs/promises'
import * as lexer    from './core/lexer.js'
import * as parser   from './core/parser.js'
import * as renderer from './core/renderer.js'
import * as log      from './core/log.js'

async function load_template(template_path){
    const template = await fs.readFile(template_path, "utf8")
    return template
}

async function load_context(context_path){
    const data    = await fs.readFile(context_path, "utf8")
    const context = JSON.parse(data)
    return context
}

function handleErrors(errors, opt){
    let ok = true
    for(const error of errors){
        if(!opt.quiet) log.printLog(error)
        if(error.level === log.LogLevel.ERROR && opt.strict === true) ok = false
    }
    return ok
}

export function render(template, context = {}, template_path = "anonymous", opt = {}){
    const options = {
        strict: false,
        quiet: false,
        ...opt
    }
    
    const tokenization = lexer.parse(template_path, template)
    if(!handleErrors(tokenization.errors, options))
        return {
            success: false,
            output: null,
            errors: tokenization.errors
        }

    const parsing = parser.parse(template_path, tokenization.tokens)
    if(!handleErrors(parsing.errors, options))
        return {
            success: false,
            output: null,
            errors: [
                ...tokenization.errors,
                ...parsing.errors
            ]
        }

    const rendering = renderer.render(template_path, parsing.nodes, context)
    if(!handleErrors(rendering.errors, options))
        return {
            success: false,
            output: null,
            errors: [
                ...tokenization.errors,
                ...parsing.errors,
                ...rendering.errors
            ]
        }

    return {
        success: true,
        output: rendering.result,
        errors: [
            ...tokenization.errors,
            ...parsing.errors,
            ...rendering.errors
        ]
    }
}

export async function renderFile(template_path, context, opt){
    try{
        const template = await load_template(template_path)
        const result   = render(template, context, template_path, opt)
        return result
    } catch(e){
        return {
            success: false,
            output: null,
            errors: [log.error(`Failed to load template ${template_path}: ${e.message}`)]
        }
    }
}

export async function renderFileWithJson(template_path, context_path, opt){
    let context
    const errors = []

    try     { context = await load_context(context_path) }
    catch(e){ errors.push(log.warning(`Failed to load context ${context_path}: ${e.message}`)) }

    const rendering = await renderFile(template_path, context, opt)
    return {
        success: rendering.success,
        output:  rendering.output,
        errors: [
            ...errors,
            ...rendering.errors
        ]
    }
}

export async function renderToFile(template_path, context_path, output_path, opt){
    const rendering = await renderFileWithJson(template_path, context_path, opt)

    if(!rendering.success) return rendering

    await fs.writeFile(output_path, rendering.output)
    return rendering
}
