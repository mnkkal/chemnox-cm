<?php

namespace Webkul\ShopManagement\Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Webkul\ShopManagement\Models\Shop;
use Webkul\ShopManagement\Models\Visit;
use Webkul\User\Models\Admin;

class VisitFactory extends Factory
{
    protected $model = Visit::class;

    public function definition(): array
    {
        return [
            'shop_id' => Shop::factory(),
            'user_id' => Admin::factory(),
            'check_in_time' => now()->subHours(rand(1, 8)),
            'check_out_time' => null,
            'check_in_latitude' => $this->faker->latitude(),
            'check_in_longitude' => $this->faker->longitude(),
            'visit_date' => $this->faker->date(),
            'notes' => $this->faker->sentence(),
        ];
    }
}
