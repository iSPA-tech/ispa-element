@php
    $plans = [
        ['id' => 'free', 'name' => 'Starter', 'price' => 0, 'period' => '/month', 'description' => 'For trying things out.'],
        ['id' => 'team', 'name' => 'Team', 'price' => 29, 'period' => '/month', 'description' => 'For small teams.', 'highlight' => true, 'seatPrice' => 6, 'ctaLabel' => 'Choose Team', 'ctaHref' => '#team'],
        ['id' => 'ent', 'name' => 'Enterprise', 'price' => null, 'priceLabel' => 'Contact us', 'description' => 'For large organisations.'],
    ];
    $features = [
        ['id' => 'projects', 'label' => 'Projects', 'group' => 'Workspace'],
        ['id' => 'storage', 'label' => 'Storage', 'group' => 'Workspace'],
        ['id' => 'export', 'label' => 'Export to PDF', 'group' => 'Workspace'],
        ['id' => 'support', 'label' => 'Email support', 'group' => 'Workspace'],
        ['id' => 'sso', 'label' => 'Single sign-on', 'group' => 'Security'],
        ['id' => 'audit', 'label' => 'Audit log', 'group' => 'Security'],
        ['id' => 'mfa', 'label' => 'Two-step sign-in', 'group' => 'Security'],
        ['id' => 'sla', 'label' => 'Uptime guarantee', 'group' => 'Security'],
    ];
    $values = [
        'projects' => ['free' => '3', 'team' => '30', 'ent' => 'Unlimited'],
        'storage' => ['free' => '1 GB', 'team' => '100 GB', 'ent' => '1 TB'],
        'export' => ['free' => true, 'team' => true, 'ent' => true],
        'support' => ['free' => true, 'team' => true, 'ent' => true],
        'sso' => ['free' => false, 'team' => false, 'ent' => true],
        'audit' => ['free' => false, 'team' => true, 'ent' => true],
        'mfa' => ['free' => true, 'team' => true, 'ent' => true],
        'sla' => ['free' => false, 'team' => false, 'ent' => '99.95%'],
    ];
@endphp
<div class="p-6">
    <x-ispa::plan-compare :plans="$plans" :features="$features" :values="$values" :seats="5" />
</div>
