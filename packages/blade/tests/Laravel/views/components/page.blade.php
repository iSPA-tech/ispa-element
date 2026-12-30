@props(['title'])
<!doctype html>
<html lang="en">
    <head>
        <meta charset="UTF-8" />
        <title>{{ $title }}</title>
        <script defer src="/element-alpine.iife.js"></script>
        <script defer src="/alpine.min.js"></script>
    </head>
    <body>{{ $slot }}</body>
</html>
