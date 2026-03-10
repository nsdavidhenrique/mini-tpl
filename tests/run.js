import fs              from "node:fs"
import { renderFileWithJson }      from "../src/engine.js"
import * as log        from "../src/core/log.js"
import * as exceptions from "../src/core/exceptions.js"

const GREEN  = "\x1b[32m"
const RED    = "\x1b[31m"
const YELLOW = "\x1b[33m"
const RESET  = "\x1b[0m"

const TESTS_PATH = `./tests`

function normalize(str){
    return str.trim().replace(/\r\n/g, "\n")
}

function getTestsDir(){
    const files = fs.readdirSync(TESTS_PATH, { withFileTypes: true })
    return files
        .filter(d => d.isDirectory())
        .map(d => d.name)
}

async function runTest(name){
    const template_path = `${name}/template.tpl`
    const context_path  = `${name}/context.json`

    const rendering = await renderFileWithJson(template_path, context_path, { strict: true, quiet: true })

    if(!rendering.success)
        return {
            result: "fail",
            errors: rendering.errors
        }

    try{
        const expected = fs.readFileSync(`${name}/expected.html`, "utf8")
        if(normalize(rendering.output) === normalize(expected)){
            return {
                result: "pass",
                errors: rendering.errors
            }
        }
    } catch(e){
        return {
            result: "fail",
            errors: [
                log.error(e.message)
            ]
        }
    }

    fs.writeFileSync(`${name}/actual.html`, rendering.output)
    return {
        result: "diff",
        errors: rendering.errors
    }
}

async function main(){
    const tests_dir = getTestsDir()

    let n_pass = 0
    let n_fail = 0
    let n_diff = 0

    const tests = []
    for(const name of tests_dir){
        const test = await runTest(`${TESTS_PATH}/${name}`)

        tests.push({
            name: name,
            ...test
        }) 

        switch(test.result){
            case "pass": ++n_pass; break;
            case "fail": ++n_fail; break;
            case "diff": ++n_diff; break;
        }
    }

    for(const test of tests){
        if(test.errors.length > 0){
            console.log(`${test.name}:`)
            for(const error of test.errors) log.printLog(error)
            console.log()
        }
    }

    console.log("Tests:")

    for(const test of tests){
        switch(test.result){
            case "pass": console.log(`    ${GREEN }PASS ${test.name}${RESET}`); break;
            case "fail": console.log(`    ${RED   }FAIL ${test.name}${RESET}`); break;
            case "diff": console.log(`    ${YELLOW}DIFF ${test.name} (see ${TESTS_PATH}/${test.name}/actual.html)${RESET}`); break;
        }
    }

    console.log()
    console.log(`${GREEN }Pass: ${n_pass}${RESET}`)
    console.log(`${RED   }Fail: ${n_fail}${RESET}`)
    console.log(`${YELLOW}Diff: ${n_diff}${RESET}`)
    console.log(`Total: ${tests.length}`)
}

main()
