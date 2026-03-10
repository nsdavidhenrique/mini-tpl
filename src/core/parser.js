import { TokenType, Loc, Range } from "./lexer.js"
import { errorAt, warningAt }    from "./log.js"
import * as exceptions           from "./exceptions.js"

function INVALID_NODE(node = '')        { return `Invalid node: ${node}` }
function INVALID_TOKEN_TYPE(type = '')  { return `Invalid token type: ${type}` }
function INVALID_TOKEN_VALUE(value = ''){ return `Invalid token value ${value}` }

export const NodeType = Object.freeze({
    TEXT:    "text",
    VAR:     "var",
    LIT:     "lit",
    INCLUDE: "include",
    EACH:    "each",
    REPEAT:  "repeat",

    ERROR: "error"
})

function Node(type, value, body = null, range) { return { type, value, body, range } }

export function parse(path, tokens){
    const errors = []

    function parseValue(token){
        switch (token.type) {
            case TokenType.TEXT: return Node(NodeType.TEXT, token.value, null, token.range)
            case TokenType.VAR:{
                const path = token.value
                    .replace(/\[(\d+)\]/g, '.$1')
                    .split('.')
                    .filter(Boolean)

                return Node(NodeType.VAR, path, null, token.range)
            }
            case TokenType.LIT:  return Node(NodeType.LIT, isNaN(token.value) ? token.value.slice(1, -1) : token.value, null, token.range)
            default:
                errors.push(warningAt(path, token.range.begin, `Invalid value token: ${token.type}`))
                return Node(NodeType.ERROR, INVALID_TOKEN_VALUE(token.value), null, token.range)
        }
    }

    let i = 0

    function parseRepeat(){
        const begin = i
        const value = parseValue(tokens[++i])

        ++i
        const block = parseBlock()

        if(value.type != NodeType.VAR && value.type != NodeType.LIT){
            let str_node = JSON.stringify(value)
            errors.push(errorAt(path, tokens[i].range.begin, `Expected a variable or literal for repeat, but got: ${str_node}`))
            return Node(NodeType.ERROR, INVALID_TOKEN_VALUE(str_node), null, value.range)
        }
        if(i >= tokens.length || tokens[i].type != TokenType.END_REPEAT){
            errors.push(errorAt(path, tokens[begin].range.begin, "Unclosed repeat"))
            return Node(NodeType.ERROR, INVALID_NODE("Unclosed repeat"), null, value.range)
        }

        return Node(NodeType.REPEAT, value, block, Range(tokens[begin].range.begin, tokens[i].range.end))
    }

    function parseEach(){
        const begin = i
        const value = parseValue(tokens[++i])

        ++i
        const block = parseBlock()

        if(value.type != NodeType.VAR){
            let str_node = JSON.stringify(value)
            errors.push(errorAt(path, tokens[i].range.begin, `Expected a variable for each, but got: ${str_node}`))
            return Node(NodeType.ERROR, INVALID_TOKEN_VALUE(str_node), null, value.range)
        }
        if(i >= tokens.length || tokens[i].type != TokenType.END_EACH){
            errors.push(errorAt(path, tokens[begin].range.begin, "Unclosed each"))
            return Node(NodeType.ERROR, INVALID_NODE("Unclosed each"), null, value.range)
        }

        return Node(NodeType.EACH, value, block, Range(tokens[begin].range.begin, tokens[i].range.end))
    }

    function parseBlock(){
        const body = []

        while(i < tokens.length) {
            switch (tokens[i].type) {
                case TokenType.TEXT:
                case TokenType.VAR:
                case TokenType.LIT: body.push(parseValue(tokens[i])); break;

                case TokenType.INCLUDE:
                    body.push(Node(NodeType.INCLUDE, parseValue(tokens[++i]), null, Range(tokens[i-1].range.begin, tokens[i].range.end)))
                    break

                case TokenType.REPEAT: body.push(parseRepeat()); break;
                case TokenType.EACH:   body.push(parseEach());   break;

                case TokenType.END_REPEAT:
                case TokenType.END_EACH: return body

                case TokenType.ERROR: break;

                default: exceptions.UNREACHABLE(`token.type == ${tokens[i].type}`)
            }

            ++i
        }

        return body
    }

    const nodes = parseBlock()

    return{
        nodes,
        errors
    }
}
