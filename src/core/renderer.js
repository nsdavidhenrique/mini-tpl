import * as fs         from "node:fs"
import { NodeType }    from "./parser.js"
import * as exceptions from "./exceptions.js"
import {
    error,
    errorAt,
    warningAt
} from "./log.js"

// TODO temp, add to the engine somehow
const ICONS_SVG_RE      = /[a-zA-Z0-9_\-\/]*icons\/[a-zA-Z0-9_\-]+\.svg/
function addClassSvg(svg, className){
    if (/<svg[^>]*class=/.test(svg))
        return svg.replace(/(<svg[^>]*class=")([^"]*)"/, `$1$2 ${className}"`)
    return svg.replace(/<svg\b/, `<svg class="${className}"`)
}

export function render(path, nodes, context){
    const errors = []

    function resolveVar(node, context){
        exceptions.assert(node.type === NodeType.VAR, "node.type === NodeTypeVar")

        let result
        let i = 1

        if(node.value[0] === "$this")        result = context.$this
        else if(node.value[0] === "$parent") result = context.$parent
        else if(node.value[0] === "$index")  result = context.$index
        else{
            result = context
            i = 0
        }

        for(; i < node.value.length; i++){
            result = result?.[node.value[i]]
        }

        if(result === undefined){
            errors.push(warningAt(path, node.range.begin, `${node.value.join('.')} does not exist in context`))
            return `{ Invalid key }`
        }

        return result
    }

    function parseValue(node, context){
        switch(node.type){
            case NodeType.LIT:  return node.value
            case NodeType.VAR:  return resolveVar(node, context)
            default:{
                errors.push(warningAt(path, node.range.begin, `Node ${node.value} of type ${node.type} is invalid as a value`))
                return `{ Invalid value }`
            }
        }
    }

    function renderInclude(include_path){
        try{
            let data = fs.readFileSync(include_path)
            if(ICONS_SVG_RE.test(include_path)) data = addClassSvg(data, "icon")
            return data
        } catch(e){
            errors.push(error(`Failed to include: ${include_path}: ${e.message}`))
            return `{ ${include_path} Not Found for include }`
        }
    }

    function renderNodes(nodes, context){
        let result   = ""

        for(const node of nodes){
            switch(node.type){
                case NodeType.TEXT: result += node.value; break;
                case NodeType.LIT:  result += node.value; break;
                case NodeType.VAR:  result += resolveVar(node, context); break;

                case NodeType.INCLUDE:{
                    const include_path = parseValue(node.value, context)
                    result += renderInclude(include_path)
                    break
                }

                case NodeType.REPEAT:{
                    const n = Number(parseValue(node.value, context)) 

                    if(Number.isNaN(n) || n <= 0){
                        errors.push(errorAt(path, node.value.range.begin, `Expected a positive number on repeat but found: ${n}`))
                        result += `{ repeat parameter is not a valid number }`
                        break
                    }

                    for(let i=0;i<n;i++)
                        result += renderNodes(node.body, context)
                    break
                }

                case NodeType.EACH:{
                    const key = node.value
                    const arr = parseValue(key, context)

                    if(!Array.isArray(arr)){
                        errors.push(errorAt(path, node.value.range.begin, `Expected array on each but found: ${arr}`))
                        result += `{ each parameter is not a valid array }`
                        break;
                    }

                    for(let i=0;i<arr.length;i++){
                        const newCtx = {
                            ...context,
                            $this: arr[i],
                            $parent: arr,
                            $index: i
                        }
                        result += renderNodes(node.body, newCtx)
                    }
                    break
                }

                case NodeType.ERROR: result += `{ ERROR: ${node.value} }`; break;

                default: exceptions.UNREACHABLE(`node.type = ${node.type}`)
            }
        }
        return result
    }

    const result = renderNodes(nodes, context)

    return {
        result,
        errors
    }
}
