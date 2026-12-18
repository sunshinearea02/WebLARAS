<?php

namespace Tests\Feature;

use App\Models\SensorLog;
use App\Models\SensorNode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Curah hujan per jam (bukan per paket) dan guncangan dari akselerometer (AI baru tidak mengisi ai_predictions). */
class HujanGuncanganTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gowa.enabled' => false]);
        Http::fake(['*' => Http::response([], 500)]);
    }

    private function node(string $code): SensorNode
    {
        return SensorNode::create(['node_code' => $code, 'node_name' => $code, 'status' => 'ACTIVE', 'desa' => 'Kemiri',
            'latitude' => -7.674, 'longitude' => 112.516]);
    }

    /** Paket tiap 12 detik, 1 tip tiap 24 detik: per paket selang-seling 0,4 / 0, tetapi per jam lancar. */
    public function test_rain_is_summed_over_the_last_hour_from_the_tip_counter(): void
    {
        $n = $this->node('NODE-02');
        // data lama (> 1 jam sebelumnya) tidak ikut dihitung
        SensorLog::create(['node_id' => $n->id, 'timestamp' => now()->subHours(3), 'rain_tips_total' => 0, 'rainfall_mm' => 9]);
        $mulai = now()->subMinutes(30)->startOfMinute();
        for ($i = 0; $i <= 150; $i++) {                       // 30 menit, 151 paket
            SensorLog::create(['node_id' => $n->id, 'timestamp' => $mulai->copy()->addSeconds(12 * $i), 'status' => 'AMAN',
                'rain_tips_total' => intdiv($i, 2), 'rainfall_mm' => $i % 2 ? 0.4 : 0.0]);
        }

        $latest = $this->getJson('/api/nodes-now')->assertOk()->json('latest');
        $this->assertSame(0.0, (float) $latest[$n->id]['rainfall_mm']);   // paket terakhir memang 0
        $this->assertEquals(30.0, $latest[$n->id]['rain_1h_mm']);         // 75 tip x 0,4 mm

        $map = collect($this->getJson('/api/nodes-now')->json('nodes'))->keyBy('node_code');
        $this->assertEquals(30.0, $map['NODE-02']['rain']);
    }

    public function test_tip_counter_reset_after_esp_restart_still_counts(): void
    {
        $n = $this->node('NODE-01');
        foreach ([10, 12, 15, 1, 3] as $i => $tip) {          // 10->15 = 5 tip, restart, 0->1->3 = 3 tip
            SensorLog::create(['node_id' => $n->id, 'timestamp' => now()->subMinutes(20 - $i), 'rain_tips_total' => $tip]);
        }

        $this->assertEquals([$n->id => 3.2], SensorLog::hujanSatuJam([SensorLog::latest('timestamp')->first()]));   // 8 x 0,4
    }

    public function test_rain_falls_back_to_rainfall_mm_when_there_is_no_tip_counter(): void
    {
        $n = $this->node('NODE-03');
        foreach ([0.4, 0.0, 0.8] as $i => $mm) {
            SensorLog::create(['node_id' => $n->id, 'timestamp' => now()->subMinutes(10 - $i), 'rainfall_mm' => $mm]);
        }
        $tanpaHujan = $this->node('NODE-04');
        SensorLog::create(['node_id' => $tanpaHujan->id, 'timestamp' => now()]);

        $hasil = SensorLog::hujanSatuJam(SensorLog::orderByDesc('id')->get()->unique('node_id'));
        $this->assertEquals(1.2, $hasil[$n->id]);
        $this->assertNull($hasil[$tanpaHujan->id]);
    }

    public function test_vibration_is_shock_from_accelerometer_when_ai_prediction_is_missing(): void
    {
        $n = $this->node('NODE-01');
        $diam   = SensorLog::create(['node_id' => $n->id, 'timestamp' => now(), 'ax' => 0, 'ay' => 0, 'az' => 16384]);
        $kena   = SensorLog::create(['node_id' => $n->id, 'timestamp' => now(), 'ax' => 0, 'ay' => 0, 'az' => 16384 * 1.25]);
        $lama   = SensorLog::create(['node_id' => $n->id, 'timestamp' => now(), 'ax' => 0, 'ay' => 0, 'az' => 9.80665]);   // m/s2
        $kosong = SensorLog::create(['node_id' => $n->id, 'timestamp' => now()]);

        $this->assertSame(0.0, $diam->fresh()->vibration);
        $this->assertSame(0.25, $kena->fresh()->vibration);
        $this->assertSame(0.0, $lama->fresh()->vibration);
        $this->assertNull($kosong->fresh()->vibration);
    }

    public function test_technical_page_shows_rain_per_hour_and_shock_label(): void
    {
        $this->actingAs(\App\Models\User::factory()->create(['role' => \App\Models\User::ROLE_ADMIN, 'status' => 'active']));
        $n = $this->node('NODE-02');
        foreach ([0, 1, 2, 3] as $i) {
            SensorLog::create(['node_id' => $n->id, 'timestamp' => now()->subMinutes(5 - $i), 'rain_tips_total' => $i * 5,
                'rainfall_mm' => 0, 'ax' => 0, 'ay' => 0, 'az' => 16384, 'status' => 'AMAN']);
        }

        $this->get('/data-teknis')->assertOk()
            ->assertSee('Guncangan')
            ->assertSee('6.0', false)          // 15 tip x 0,4 mm dalam 1 jam
            ->assertDontSee('>Vibrasi<', false);
    }
}
