<?php

use Database\Seeders\PackageAndGuideSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(PackageAndGuideSeeder::class);
});

test('can list active tour packages and fetch single package details', function () {
    $res = $this->getJson('/api/v1/packages');
    $res->assertStatus(200)->assertJson(['success' => true]);
    expect($res->json('data'))->toHaveCount(3);

    $detail = $this->getJson('/api/v1/packages/package_a');
    $detail->assertStatus(200)
        ->assertJson([
            'success' => true,
            'data' => [
                'package_code' => 'package_a',
            ],
        ]);

    $missing = $this->getJson('/api/v1/packages/nonexistent-pkg');
    $missing->assertStatus(404);
});

test('supports web booking inquiry payload without optional travel_date and christian_pilgrim role', function () {
    $res = $this->postJson('/api/v1/packages/inquire', [
        'package_code' => 'package_b',
        'traveler_name' => 'Elena Santos',
        'traveler_email' => 'elena@example.com',
        'traveler_phone' => '+63 917 222 3333',
        'user_role' => 'christian_pilgrim',
        'pax_count' => 2,
    ]);

    $res->assertStatus(201)
        ->assertJson(['success' => true])
        ->assertJsonStructure([
            'data' => ['booking_reference', 'package_title', 'status'],
        ]);
});

test('full booking inquiry to payment confirmation to digital voucher flow works', function () {
    $inquire = $this->postJson('/api/v1/packages/inquire', [
        'package_code' => 'package_a',
        'user_name' => 'Ahmad bin Abdullah',
        'user_email' => 'ahmad@example.com',
        'user_phone' => '+60 12 345 6789',
        'user_role' => 'halal_tourist',
        'pax_count' => 2,
        'travel_date' => '2026-12-20',
        'payment_channel' => 'gcash',
        'payment_status' => 'unpaid',
    ]);

    $inquire->assertStatus(201);
    $ref = $inquire->json('data.booking_reference');
    expect($ref)->toStartWith('PKG-2026-');

    $pay = $this->postJson("/api/v1/packages/bookings/{$ref}/pay", [
        'payment_channel' => 'gcash',
    ]);
    $pay->assertStatus(200)
        ->assertJson([
            'success' => true,
            'data' => [
                'status' => 'confirmed',
                'payment_status' => 'paid',
                'auto_confirmed' => true,
            ],
        ]);

    $voucher = $this->getJson("/api/v1/packages/bookings/{$ref}/voucher");
    $voucher->assertStatus(200)
        ->assertJson([
            'success' => true,
            'data' => [
                'booking_reference' => $ref,
                'status' => 'confirmed',
            ],
        ])
        ->assertJsonStructure([
            'data' => ['voucher_code', 'qr_code_payload', 'assigned_guide', 'financial_breakdown'],
        ]);

    $missingVoucher = $this->getJson('/api/v1/packages/bookings/NO-SUCH-REF/voucher');
    $missingVoucher->assertStatus(404);
});
