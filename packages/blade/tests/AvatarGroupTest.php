<?php

namespace IspaTech\Element\Blade\Tests;

class AvatarGroupTest extends TestCase
{
    private function people(): array
    {
        return [
            ['name' => 'Linh Tran', 'src' => '/linh.jpg'],
            ['name' => 'Minh Vuong'],
            ['name' => 'An'],
            ['name' => 'Bao Nguyen Van'],
            ['name' => 'Chi Le'],
            ['name' => 'Dung Pham'],
        ];
    }

    public function test_it_is_a_named_group_with_the_avatars_up_to_max_and_a_chip_for_the_rest(): void
    {
        $html = $this->render('<x-ispa::avatar-group :items="$items" label="Assignees" />', ['items' => $this->people()]);
        $dom = $this->dom($html);
        $root = $this->root($html);

        $this->assertSame('group', $root->getAttribute('role'));
        $this->assertSame('Assignees', $root->getAttribute('aria-label'));
        $this->assertStringContainsString('-space-x-1', $root->getAttribute('class'));
        $this->assertStringContainsString('*:ring-surface', $root->getAttribute('class'));
        $this->assertSame(5, $dom->query('//*[contains(@class, "i-avatar ")]')->length);
        $this->assertSame('+2', trim($dom->query('//*[@data-part="more"]')->item(0)->textContent));
    }

    public function test_the_group_and_the_chip_are_named_from_the_language(): void
    {
        $html = $this->render('<x-ispa::avatar-group :items="$items" />', ['items' => $this->people()]);
        $dom = $this->dom($html);
        $this->assertSame('Members', $this->root($html)->getAttribute('aria-label'));
        $chip = $dom->query('//*[@data-part="more"]')->item(0);
        $this->assertSame('2 more: Chi Le, Dung Pham', $dom->query('.//*[@role="img"]', $chip)->item(0)->getAttribute('aria-label'));
        $this->assertSame('Chi Le, Dung Pham', $chip->getAttribute('title'));

        $this->app->setLocale('vi');
        $vi = $this->render('<x-ispa::avatar-group :items="$items" />', ['items' => $this->people()]);
        $this->assertSame('Thành viên', $this->root($vi)->getAttribute('aria-label'));
        $this->assertSame('Thêm 2 người: Chi Le, Dung Pham', $this->dom($vi)->query('//*[@data-part="more"]//*[@role="img"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_a_picture_for_a_person_with_a_src_and_initials_for_the_rest(): void
    {
        $dom = $this->dom($this->render('<x-ispa::avatar-group :items="$items" />', ['items' => $this->people()]));
        $images = $dom->query('//img');
        $this->assertSame(1, $images->length);
        $this->assertSame('/linh.jpg', $images->item(0)->getAttribute('src'));
        $this->assertSame('Linh Tran', $images->item(0)->getAttribute('alt'));
        $labels = array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//*[@role="img"]//span[@aria-hidden="true"]')));
        $this->assertSame(['LT', 'MV', 'A', 'BN'], $labels);
    }

    public function test_no_chip_when_everyone_fits_and_max_zero_shows_only_the_chip(): void
    {
        $all = $this->dom($this->render('<x-ispa::avatar-group :items="$items" :max="6" />', ['items' => $this->people()]));
        $this->assertSame(0, $all->query('//*[@data-part="more"]')->length);
        $none = $this->dom($this->render('<x-ispa::avatar-group :items="$items" :max="0" />', ['items' => $this->people()]));
        $this->assertSame('+6', trim($none->query('//*[@data-part="more"]')->item(0)->textContent));
    }

    public function test_avatars_overlap_less_where_the_letters_have_less_room(): void
    {
        foreach (['small' => '-space-x-0.5', 'default' => '-space-x-1', 'large' => '-space-x-1', 'huge' => '-space-x-1', '72' => '-space-x-[0.17em]'] as $size => $overlap) {
            $classes = explode(' ', $this->root($this->render('<x-ispa::avatar-group :items="$items" :size="$size" />', ['items' => $this->people(), 'size' => $size]))->getAttribute('class'));
            $this->assertSame([$overlap], array_values(array_filter($classes, fn ($class) => str_starts_with($class, '-space-x'))), (string) $size);
            $this->assertContains('**:data-[part=fallback]:text-[0.85em]', $classes);
        }
    }

    public function test_the_size_goes_to_every_avatar_and_avatars_in_the_slot_are_kept(): void
    {
        $html = $this->render('<x-ispa::avatar-group :items="$items" size="large" />', ['items' => $this->people()]);
        $this->assertSame(0, $this->dom($html)->query('//*[contains(@class, "i-avatar ") and not(contains(@class, "size-10"))]')->length);

        $slot = $this->dom($this->render('<x-ispa::avatar-group><x-ispa::avatar alt="Linh Tran" /><x-ispa::avatar alt="An" /></x-ispa::avatar-group>'));
        $this->assertSame(2, $slot->query('//*[contains(@class, "i-avatar ")]')->length);
    }
}
