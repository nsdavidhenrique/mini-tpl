<html>
    <body>
        {{ each metasyntactic_variable }}<p>{{ $index }}. {{ $this }}</p>{{ /each }}   
    </body>
</html>
