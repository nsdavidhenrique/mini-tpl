<html>
    <body>
    {{repeat 3}}
        {{ each sequence }}<p>{{ each $this }}{{ $this }} {{ /each }}</p> {{ /each }}
    {{ /repeat }}
    </body>
</html>
