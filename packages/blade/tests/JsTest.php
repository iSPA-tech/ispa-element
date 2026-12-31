<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Js;
use PHPUnit\Framework\Attributes\Test;

class JsTest extends TestCase
{
    #[Test]
    public function a_value_is_a_literal_without_a_character_that_html_reads(): void
    {
        $data = ['text' => "It's \"<b>\" & \\ \u{2028}", 'list' => [1, -2.5, null, true], 'empty' => [], 'object' => (object) []];
        $literal = (string) Js::from($data);

        $this->assertDoesNotMatchRegularExpression('/["<>&\x{2028}]/u', $literal);
        $this->assertSame('{\'text\':\'It\u0027s \u0022\u003Cb\u003E\u0022 \u0026 \\\\ \u2028\',\'list\':[1,-2.5,null,true],\'empty\':[],\'object\':{}}', $literal);
        $this->assertSame("'a'", (string) Js::from('a'));
        $this->assertSame('null', (string) Js::from(null));
    }

    #[Test]
    public function an_object_that_writes_its_own_json_cannot_end_the_text(): void
    {
        $data = new class implements \Illuminate\Contracts\Support\Jsonable
        {
            public function toJson($options = 0)
            {
                return (string) json_encode(['name' => "' + alert(1) + '"]);
            }
        };

        $this->assertSame("{'name':'\\u0027 + alert(1) + \\u0027'}", (string) Js::from($data));
        $this->assertSame("'\\u003Cb\\u003EHi\\u003C\\/b\\u003E'", (string) Js::from(new \Illuminate\Support\HtmlString('<b>Hi</b>')));
        $this->assertSame("'North'", (string) Js::from(Side::North));
    }

    #[Test]
    public function no_view_writes_an_expression_that_the_csp_build_of_alpine_cannot_read(): void
    {
        $found = [];
        foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(dirname(__DIR__).'/resources/views', \FilesystemIterator::SKIP_DOTS)) as $file) {
            $source = (string) file_get_contents($file->getPathname());
            if (str_contains($source, 'Illuminate\Support\Js')) {
                $found[] = $file->getFilename().': Js::from of Laravel writes JSON.parse';
            }
            preg_match_all('/(?:x-(?:data|init|on|bind|show|text|model|effect|if|for)[\w:.\-]*|@[a-z][\w:.\-]*)="([^"]*)"/', (string) preg_replace('/\{\{--.*?--\}\}/s', '', $source), $matches);
            // The same directives as names in a PHP array, up to the end of the line.
            preg_match_all('/[\'"](?:x-(?:data|init|on|bind|show|text|model|effect|if|for)[\w:.\-]*|@[a-z][\w:.\-]*)[\'"] => (["\'].*?["\'])(?=[,\])])/', $source, $listed);
            foreach ([...$matches[1], ...$listed[1]] as $expression) {
                if (preg_match('/=>|`|;\s*\S|\.\.\.|\b(?:const|let|if|function|document|window|JSON|Math|setTimeout|FormData|String|Object|Array|Number)\b|\\$(?:el|root|refs)[\w.]* = |\?\?|\?\./', (string) preg_replace("/'[^']*'|\{\{.*?\}\}/s", '', $expression))) {
                    $found[] = $file->getFilename().': '.$expression;
                }
            }
        }
        $this->assertSame([], $found);
    }
}

enum Side
{
    case North;
}
