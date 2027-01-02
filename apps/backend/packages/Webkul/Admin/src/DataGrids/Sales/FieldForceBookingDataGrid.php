<?php

namespace Webkul\Admin\DataGrids\Sales;

use Illuminate\Support\Facades\DB;
use Webkul\DataGrid\DataGrid;

class FieldForceBookingDataGrid extends DataGrid
{
    public function prepareQueryBuilder()
    {
        $queryBuilder = DB::table('orders')
            ->leftJoin('shops', 'orders.shop_id', '=', 'shops.id')
            ->select(
                'orders.id as id',
                'orders.increment_id as increment_id',
                'orders.customer_first_name as customer_first_name',
                'orders.customer_email as customer_email',
                'orders.status as status',
                'orders.base_grand_total as grand_total',
                'orders.created_at as created_at',
                'shops.name as shop_name'
            )
            ->whereNotNull('orders.shop_id');

        $this->addFilter('id', 'orders.id');
        $this->addFilter('increment_id', 'orders.increment_id');
        $this->addFilter('customer_first_name', 'orders.customer_first_name');
        $this->addFilter('customer_email', 'orders.customer_email');
        $this->addFilter('status', 'orders.status');
        $this->addFilter('base_grand_total', 'orders.base_grand_total');
        $this->addFilter('created_at', 'orders.created_at');
        $this->addFilter('shop_name', 'shops.name');

        return $queryBuilder;
    }

    public function prepareColumns()
    {
        $this->addColumn([
            'index' => 'increment_id',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.order-id'),
            'type' => 'string',
            'searchable' => true,
            'sortable' => true,
            'filterable' => true,
        ]);

        $this->addColumn([
            'index' => 'customer_first_name',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.customer'),
            'type' => 'string',
            'searchable' => true,
            'sortable' => true,
            'filterable' => true,
            'closure' => function ($row) {
                return $row->customer_first_name.' ('.$row->customer_email.')';
            },
        ]);

        $this->addColumn([
            'index' => 'shop_name',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.shop'),
            'type' => 'string',
            'searchable' => true,
            'sortable' => true,
            'filterable' => true,
        ]);

        $this->addColumn([
            'index' => 'status',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.status'),
            'type' => 'string',
            'searchable' => false,
            'sortable' => true,
            'filterable' => true,
            'closure' => function ($row) {
                $badge = match ($row->status) {
                    'processing' => 'badge-warning',
                    'completed' => 'badge-success',
                    'pending_approval' => 'badge-info',
                    'pending' => 'badge-info',
                    'canceled' => 'badge-danger',
                    'closed' => 'badge-secondary',
                    default => 'badge-secondary',
                };

                return '<span class="'.$badge.'">'.ucfirst(str_replace('_', ' ', $row->status)).'</span>';
            },
        ]);

        $this->addColumn([
            'index' => 'grand_total',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.grand-total'),
            'type' => 'integer',
            'searchable' => false,
            'sortable' => true,
            'filterable' => true,
            'closure' => function ($row) {
                return core()->formatBasePrice($row->grand_total);
            },
        ]);

        $this->addColumn([
            'index' => 'created_at',
            'label' => trans('admin::app.sales.field-force-bookings.datagrid.created-at'),
            'type' => 'datetime',
            'searchable' => false,
            'sortable' => true,
            'filterable' => true,
            'filterable_type' => 'datetime_range',
        ]);
    }

    public function prepareActions()
    {
        $this->addAction([
            'icon' => 'icon-view',
            'title' => trans('admin::app.sales.field-force-bookings.datagrid.view'),
            'method' => 'GET',
            'url' => function ($row) {
                return route('admin.sales.orders.view', $row->id);
            },
        ]);
    }
}
