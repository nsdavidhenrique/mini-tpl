# mini-tpl

mini-tpl is a small and simple template engine for JavaScript.

It focuses on being **lightweight, predictable and easy to embed in projects**.

## Features

- Lightweight template engine
- Simple syntax
- No dependencies
- CLI support
- Easy to embed in projects

## Example

Template:

```
<h1>{{ title }}</h1>

<ul>
{{ each users }}
    <li>{{ this.name }}</li>
{{ /each }}
</ul>
```

Context:

```
{
  "title": "Users",
  "users": [
    { "name": "Alice" },
    { "name": "Bob" }
  ]
}
```

Result:

```
<h1>Users</h1>

<ul>
    <li>Alice</li>
    <li>Bob</li>
</ul>
```

## Usage

### JavaScript API

```javascript
import { render } from "./engine.js"

const template = `
<h1>{{ title }}</h1>
`

const context = {
    title: "Hello"
}

const result = render(template, context)

console.log(result)
```

### CLI

```console
node src/cli.js template.html context.json -o output.html
```

## Template Syntax

### Variables

```
{{ name }}
{{ user.name }}
{{ users[0] }}
```

### Loops

```
{{ each users }}
    {{ this.name }}
{{ /each }}
```

Available variables inside `each`:

```
this    current element
parent  array being iterated
index   current index
```

### Repeat

```
{{ repeat 3 }}
    Hello
{{ /repeat }}
```

### Includes

```
{{ include "header.html" }}
```

## Roadmap

Future improvements planned for mini-tpl:

- if / else blocks
- filters
- raw blocks
- normalize include path

## License

This project is licensed under the MIT License.
