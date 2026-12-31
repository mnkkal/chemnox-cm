<x-admin::layouts>
    <x-slot:title>
        Dollar Connect ERP Data
    </x-slot>

    <div class="flex items-center justify-between gap-4 max-sm:flex-wrap">
        <div>
            <p class="text-xl font-bold text-gray-800 dark:text-white">
                Dollar Connect ERP Data
            </p>
            <p class="text-xs text-gray-500">
                Auto-syncs every 30 minutes via scheduler. Last sync: {{ $stats['last_sync'] ?? 'Never' }}
            </p>
        </div>

        @if (bouncer()->hasPermission('dollar_connect.sync'))
            <form method="POST" action="{{ route('admin.dollar-connect.sync') }}">
                @csrf
                <button
                    type="submit"
                    class="primary-button"
                    style="background-color:#2E2157;border-color:#2E2157;"
                >
                    Sync Now from Dollar Connect
                </button>
            </form>
        @endif
    </div>

    <!-- Summary KPI Cards -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;margin-top:16px;">
        @foreach ([
            ['label' => 'ERP Products (DC-*)', 'value' => number_format($stats['products']), 'color' => '#2E2157'],
            ['label' => 'Chemnox Products', 'value' => number_format($stats['chemnox_products']), 'color' => '#2E2157'],
            ['label' => 'Accounts / Parties', 'value' => number_format($stats['accounts']), 'color' => '#2E2157'],
            ['label' => 'Receivable Bills', 'value' => number_format($stats['receivables']), 'color' => '#2E2157'],
            ['label' => 'Total Outstanding', 'value' => '₹'.number_format($stats['outstanding_total'], 2), 'color' => '#F58F20'],
            ['label' => '90+ Days OD Bills', 'value' => number_format($stats['od_90_count']).' (₹'.number_format($stats['od_90_total'], 0).')', 'color' => '#b91c1c'],
            ['label' => 'Bill Statements', 'value' => number_format($stats['statements']), 'color' => '#2E2157'],
            ['label' => 'Pending Orders', 'value' => number_format($stats['orders']), 'color' => '#2E2157'],
        ] as $card)
            <div style="background:#fff;border:1px solid #e5e7eb;border-top:3px solid {{ $card['color'] }};border-radius:8px;padding:14px;">
                <div style="font-size:12px;color:#64748b;font-weight:600;">{{ $card['label'] }}</div>
                <div style="font-size:18px;font-weight:800;color:{{ $card['color'] }};margin-top:4px;">{{ $card['value'] }}</div>
            </div>
        @endforeach
    </div>

    <!-- Tabs & Search -->
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:20px;margin-bottom:12px;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
            @foreach ([
                'receivables' => 'Receivable Invoices ('.$stats['receivables'].')',
                'accounts' => 'Accounts / Customers ('.$stats['accounts'].')',
                'statements' => 'Statements ('.$stats['statements'].')',
                'masters' => 'Groups & Locations ('.($stats['groups'] + $stats['locations']).')',
                'orders' => 'Pending Orders ('.$stats['orders'].')',
            ] as $key => $label)
                <a
                    href="{{ route('admin.dollar-connect.index', ['tab' => $key]) }}"
                    style="padding:8px 14px;border-radius:6px;font-size:13px;font-weight:700;text-decoration:none;border:1px solid {{ $tab === $key ? '#2E2157' : '#d1d5db' }};background:{{ $tab === $key ? '#2E2157' : '#fff' }};color:{{ $tab === $key ? '#fff' : '#374151' }};"
                >
                    {{ $label }}
                </a>
            @endforeach
        </div>

        @if (in_array($tab, ['receivables', 'accounts', 'statements'], true))
            <form method="GET" action="{{ route('admin.dollar-connect.index') }}" style="display:flex;gap:8px;align-items:center;">
                <input type="hidden" name="tab" value="{{ $tab }}" />
                @if ($tab === 'receivables')
                    <label style="font-size:12px;display:flex;align-items:center;gap:4px;cursor:pointer;">
                        <input type="checkbox" name="od_only" value="1" {{ $odOnly ? 'checked' : '' }} onchange="this.form.submit()" />
                        90+ Days OD only
                    </label>
                @endif
                <input
                    type="text"
                    name="search"
                    value="{{ $search }}"
                    placeholder="Search name, code, invoice..."
                    style="border:1px solid #d1d5db;border-radius:6px;padding:6px 10px;font-size:13px;"
                />
                <button type="submit" style="padding:6px 12px;border-radius:6px;background:#F58F20;color:#fff;font-size:13px;font-weight:700;border:none;cursor:pointer;">
                    Search
                </button>
            </form>
        @endif
    </div>

    <!-- Tab Panels -->
    <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;overflow-x:auto;">
        @if ($tab === 'receivables')
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <thead>
                    <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:left;">
                        <th style="padding:10px 12px;">Invoice No</th>
                        <th style="padding:10px 12px;">Date</th>
                        <th style="padding:10px 12px;">Account</th>
                        <th style="padding:10px 12px;">Inv Amount</th>
                        <th style="padding:10px 12px;">Outstanding</th>
                        <th style="padding:10px 12px;">Days OD</th>
                        <th style="padding:10px 12px;">Status</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($receivables as $row)
                        <tr style="border-bottom:1px solid #f1f5f9;">
                            <td style="padding:10px 12px;font-weight:600;">{{ $row->inv_no }}</td>
                            <td style="padding:10px 12px;">{{ $row->inv_date }}</td>
                            <td style="padding:10px 12px;">{{ $row->account_name }} <span style="color:#64748b;">(#{{ $row->account_code }})</span></td>
                            <td style="padding:10px 12px;">₹{{ number_format($row->inv_amount, 2) }}</td>
                            <td style="padding:10px 12px;font-weight:700;">₹{{ number_format($row->outstanding_amount, 2) }}</td>
                            <td style="padding:10px 12px;">{{ $row->days_overdue }}</td>
                            <td style="padding:10px 12px;">
                                @if ($row->is_od_90_plus)
                                    <span style="background:#fee2e2;color:#b91c1c;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">90+ Days OD</span>
                                @elseif ($row->outstanding_amount > 0)
                                    <span style="background:#fef3c7;color:#b45309;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Open</span>
                                @else
                                    <span style="background:#dcfce7;color:#15803d;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Settled</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" style="padding:20px;text-align:center;color:#64748b;">No receivable records found. Click "Sync Now from Dollar Connect".</td></tr>
                    @endforelse
                </tbody>
            </table>
            <div style="padding:12px;">{{ $receivables->links() }}</div>
        @elseif ($tab === 'accounts')
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <thead>
                    <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:left;">
                        <th style="padding:10px 12px;">Code</th>
                        <th style="padding:10px 12px;">Account / Party Name</th>
                        <th style="padding:10px 12px;">Last Updated</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($accounts as $acc)
                        <tr style="border-bottom:1px solid #f1f5f9;">
                            <td style="padding:10px 12px;font-weight:600;">{{ $acc->code }}</td>
                            <td style="padding:10px 12px;">{{ $acc->name }}</td>
                            <td style="padding:10px 12px;color:#64748b;">{{ $acc->updated_at }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="3" style="padding:20px;text-align:center;color:#64748b;">No accounts synced yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
            <div style="padding:12px;">{{ $accounts->links() }}</div>
        @elseif ($tab === 'statements')
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <thead>
                    <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:left;">
                        <th style="padding:10px 12px;">Ref No</th>
                        <th style="padding:10px 12px;">Date</th>
                        <th style="padding:10px 12px;">Account</th>
                        <th style="padding:10px 12px;">Amount</th>
                        <th style="padding:10px 12px;">Balance</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($statements as $row)
                        <tr style="border-bottom:1px solid #f1f5f9;">
                            <td style="padding:10px 12px;font-weight:600;">{{ $row->inv_no }}</td>
                            <td style="padding:10px 12px;">{{ $row->inv_date }}</td>
                            <td style="padding:10px 12px;">{{ $row->account_name }}</td>
                            <td style="padding:10px 12px;">₹{{ number_format($row->inv_amount, 2) }}</td>
                            <td style="padding:10px 12px;">₹{{ number_format($row->outstanding_amount, 2) }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" style="padding:20px;text-align:center;color:#64748b;">No statements synced yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
            <div style="padding:12px;">{{ $statements->links() }}</div>
        @elseif ($tab === 'masters')
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;padding:16px;">
                <div>
                    <h3 style="font-weight:700;color:#2E2157;margin-bottom:8px;">Locations / Warehouses ({{ $locations->count() }})</h3>
                    @foreach ($locations as $loc)
                        <div style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;"><strong>{{ $loc->code }}</strong> — {{ $loc->name }}</div>
                    @endforeach
                </div>
                <div>
                    <h3 style="font-weight:700;color:#2E2157;margin-bottom:8px;">Account Groups ({{ $groups->count() }})</h3>
                    @foreach ($groups as $g)
                        <div style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;"><strong>{{ $g->code }}</strong> — {{ $g->name }}</div>
                    @endforeach
                </div>
            </div>
        @else
            <div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">
                @if ($orders->isEmpty())
                    No pending sale or purchase orders returned by Dollar Connect (`pendingorder` returned 0 records).
                @else
                    {{ $orders->count() }} orders synced.
                @endif
            </div>
        @endif
    </div>
</x-admin::layouts>
