import { errorAt, warningAt} from "./log.js"
import * as exceptions       from "./exceptions.js"

export const TokenType = Object.freeze({
    TEXT:       "text",
    VAR:        "var",
    LIT:        "lit",
    INCLUDE:    "include",
    EACH:       "each",
    END_EACH:   "/each",
    REPEAT:     "repeat",
    END_REPEAT: "/repeat",

    ERROR:      "error"
})

function Token(type, value, range) { return { type, value, range } }

export function Loc(line, column){ return { line, column } }

export function Range(begin, end){ return { begin, end } }

export function parse(path, source){
    let i      = 0
    let line   = 1
    let column = 1
    
    let last_line   = 0
    let last_column = 0

    const tokens      = []
    const errors      = []
    let   buffer      = ""
    let   token_begin = null
    let   brace_depth = 0

    function advance(){
        last_line   = line
        last_column = column
        const ch = source[i++]
        if (ch === '\n') {
            line++
            column = 1
        } else {
            column++
        }
        return ch
    }

    function flushBuffer(){
        if(!buffer) return

        let range = Range(token_begin, Loc(last_line, last_column))

        if(brace_depth == 0){
            tokens.push(Token(TokenType.TEXT, buffer, range));
        } else{
            switch(buffer){
                case TokenType.INCLUDE:    tokens.push(Token(TokenType.INCLUDE,    null, range)); break;
                case TokenType.EACH:       tokens.push(Token(TokenType.EACH,       null, range)); break;
                case TokenType.END_EACH:   tokens.push(Token(TokenType.END_EACH,   null, range)); break;
                case TokenType.REPEAT:     tokens.push(Token(TokenType.REPEAT,     null, range)); break;
                case TokenType.END_REPEAT: tokens.push(Token(TokenType.END_REPEAT, null, range)); break;
                default:{
                    exceptions.assert(buffer, `buffer !== ""`)

                    if(buffer[0] == "\"" && buffer[buffer.length - 1] == "\"" ||
                       buffer[0] == "\'" && buffer[buffer.length - 1] == "\'"){
                        tokens.push(Token(TokenType.LIT, buffer, range))
                    }
                    else if(!isNaN(buffer)){
                        tokens.push(Token(TokenType.LIT, buffer, range))
                    }
                    else{
                        tokens.push(Token(TokenType.VAR, buffer, range))
                    }
                }
            }
        }

        buffer = ""
        token_begin = null
    }


    while(i < source.length){
        if(source[i] === "{" && source[i + 1] === "{"){
            flushBuffer()
            ++brace_depth
            advance()
            advance()
            continue
        }

        if(source[i] === "}" && source[i + 1] === "}"){
            flushBuffer()
            if(brace_depth == 0){
                // No reason to create error token
                errors.push(errorAt(path, Loc(line, column), `Unexpected }}`))
            } else{
                --brace_depth;
            }
            advance()
            advance()
            continue
        }

        if(brace_depth > 0){
            if(source[i] === " "){
                flushBuffer()
                advance()
                continue
            }

            if(!token_begin) token_begin = Loc(line, column)
            buffer += advance()
            continue
        }

        if(!token_begin) token_begin = Loc(line, column)
        buffer += advance()
    }

    if(brace_depth > 0){
        errors.push(errorAt(path, token_begin, `Unclosed {{`))
        tokens.push(Token(TokenType.ERROR, "Unclosed {{", Range(token_begin, Loc(last_line, last_column))))
    }

    flushBuffer()
    return {
        tokens,
        errors
    }
}

