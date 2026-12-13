<?php

namespace Tests\Feature;

use App\Models\SensorLog;
use App\Models\SensorNode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Pantauan Lereng per desa: data terbaru semua titik & riwayat per titik. */
class LiveMonitoringPerDesaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gowa.enabled' => false]);
        Http::fake(['*' => Http::response([], 500)]); // tanpa panggilan keluar (BMKG / WhatsApp)
    }

    private function node(string $code, string $desa): SensorNode
    {
        return SensorNode::create(['node_code' => $code, 'node_name' => $code, 'status' => 'ACTIVE', 'desa' => $desa,
            'latitude' => -7.674, 'longitude' => 112.516]);
    }

    public function test_nodes_now_returns_every_node_with_desa_age_and_latest_row(): void
    {
        $kemiri = $this->node('NODE-01', 'Kemiri');
        $pacet  = $this->node('NODE-03', 'Pacet');
        SensorLog::create(['node_id' => $kemiri->id, 'timestamp' => now()->subMinutes(40), 'status' => 'AMAN', 'kelembapan_dangkal' => 40]);
        SensorLog::create(['node_id' => $kemiri->id, 'timestamp' => now()->subMinutes(2), 'status' => 'WASPADA', 'forecast_status' => 'BAHAYA', 'kelembapan_dangkal' => 70]);
        SensorLog::create(['node_id' => $pacet->id, 'timestamp' => now()->subMinutes(30), 'status' => 'AMAN', 'kelembapan_dangkal' => 35]);

        $res = $this->getJson('/api/nodes-now')->assertOk();

        $nodes = collect($res->json('nodes'))->keyBy('node_code');
        $this->assertSame('Kemiri', $nodes['NODE-01']['desa']);
        $this->assertSame('WASPADA', $nodes['NODE-01']['status']);
        $this->assertLessThanOrEqual(3, $nodes['NODE-01']['age_min']);
        $this->assertGreaterThan(15, $nodes['NODE-03']['age_min']); // dianggap tidak mengirim data di halaman
        $this->assertSame('BAHAYA', $nodes['NODE-01']['forecast']);   // prediksi 1 jam ke depan
        $this->assertNull($nodes['NODE-03']['forecast']);

        $latest = $res->json('latest');
        $this->assertSame('WASPADA', $latest[$kemiri->id]['status_ai']);
        $this->assertEquals(70, $latest[$kemiri->id]['soil_moisture']);
    }

    public function test_history_endpoints_can_be_filtered_per_node(): void
    {
        $a = $this->node('NODE-01', 'Kemiri');
        $b = $this->node('NODE-02', 'Kemiri');
        foreach ([[$a, 'AMAN'], [$a, 'WASPADA'], [$b, 'BAHAYA']] as $i => [$n, $st]) {
            SensorLog::create(['node_id' => $n->id, 'timestamp' => now()->subMinutes(10 - $i), 'status' => $st, 'kelembapan_dangkal' => 50]);
        }

        $this->assertSame(['AMAN', 'WASPADA'], collect($this->getJson('/api/status-history?node_id=' . $a->id)->json())->pluck('status_ai')->all());
        $this->assertSame(['BAHAYA'], collect($this->getJson('/api/forecast-history?node_id=' . $b->id)->json())->pluck('status')->all());
        $this->assertCount(3, $this->getJson('/api/status-history')->json()); // tanpa filter: perilaku lama
    }

    /** Admin & kader: header sama dengan warga, plus halaman Data Teknis di menu profil. */
    public function test_admin_and_kader_get_the_same_new_layout(): void
    {
        $this->node('NODE-01', 'Kemiri');

        foreach ([\App\Models\User::ROLE_KADER, \App\Models\User::ROLE_ADMIN] as $role) {
            $user = \App\Models\User::factory()->create(['role' => $role, 'status' => 'ACTIVE']);

            $this->actingAs($user)->get('/data-teknis')
                ->assertOk()
                ->assertSee('id="desaBar"', false)
                ->assertSee('id="predChart"', false)
                ->assertDontSee('id="forecastStatusChart"', false)
                ->assertDontSee('data-view-btn="warga"', false)  // khusus tampilan teknis
                ->assertSee('id="profilBtn"', false)
                ->assertSee('id="fabCallBtn"', false);

            $this->actingAs($user)->get('/')
                ->assertOk()
                ->assertSee(route('teknis.index'), false)       // Dashboard Sensor di navbar & menu profil
                ->assertSee('Dashboard Sensor')
                ->assertSee('Data Lanskap')
                ->assertSee(route('lanskap.index'), false)
                ->assertDontSee('data-nav="edukasi"', false)    // petugas: Edukasi & Kontak tidak di navbar
                ->assertDontSee('data-nav="kontak"', false)
                ->assertDontSee('id="dashboard-page"', false)
                ->assertDontSee('Wilayah pilot Kec. Pacet');    // pita atas sudah dihapus

            foreach (['/lanskap', '/verifikasi-peringatan', '/data-realtime', '/peta-evakuasi'] as $url) {
                $this->actingAs($user)->get($url)
                    ->assertOk()
                    ->assertSee('id="profilBtn"', false)
                    ->assertSee('id="fabCallBtn"', false)
                    ->assertSee(route('kontak.index'), false);
            }

            auth()->logout();
        }
    }

    /** Peta Evakuasi: pilih desa, daftar node lipat, daftar hambatan, dan pop-up sendiri (tanpa alert/confirm browser). */
    public function test_evacuation_map_has_desa_picker_node_dropdown_and_hazard_list(): void
    {
        $this->node('NODE-01', 'Kemiri');
        $this->node('NODE-03', 'Pacet');

        $html = $this->get('/peta-evakuasi')
            ->assertOk()
            ->assertSee('id="desaBar"', false)
            ->assertSee('id="hazardList"', false)
            ->assertSee('id="larasDialog"', false)
            ->assertSee('id="mapHint"', false)
            ->assertSee('id="nodeList"', false)               // daftar titik lipat (diisi skrip)
            ->assertDontSee('id="statusDesa"', false)         // kartu status desa sudah dihapus
            ->assertSee('Prediksi 1 jam ke depan', false)
            ->assertSee('Pemantauan Lereng &amp; Rute Evakuasi', false)
            ->assertSee('RADIUS_M = 50', false)               // lingkaran radius 50 m (jarak antar node ±100 m)
            ->assertSee('nodes-now', false)                   // diperbarui otomatis
            ->assertSee('"desa":"Pacet"', false)
            ->getContent();

        $this->assertDoesNotMatchRegularExpression('/[^\w.]alert\(|[^\w.]confirm\(/', $html);
    }

    public function test_technical_page_is_staff_only_and_has_desa_and_node_pickers(): void
    {
        $this->node('NODE-01', 'Kemiri');

        // Warga / tamu tidak bisa membuka Data Teknis
        $this->get('/data-teknis')->assertRedirect(route('login'));

        $kader = \App\Models\User::factory()->create(['role' => \App\Models\User::ROLE_KADER, 'status' => 'ACTIVE']);
        $html = $this->actingAs($kader)->get('/data-teknis')
            ->assertOk()
            ->assertSee('id="desaBar"', false)
            ->assertSee('id="nodeBar"', false)
            ->assertSee('id="predChart"', false)
            ->assertSee('/api/nodes-now', false)
            ->getContent();

        // Tiap grafik Data Teknis punya keterangan cara membaca (4 riwayat + prediksi + keyakinan + proyeksi)
        $this->assertSame(7, substr_count($html, '<b>Cara membaca:</b>'));
    }

    public function test_old_live_link_and_menu_point_to_monitoring_map(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('Pemantauan &amp; Evakuasi', false)
            ->assertDontSee('Dashboard Sensor')                 // menu petugas tidak tampil untuk warga
            ->assertSee('data-nav="edukasi"', false)            // warga tetap punya Edukasi
            ->assertDontSee('data-nav="kontak"', false)         // Kontak & Tanya LARAS dihapus dari navbar
            ->assertDontSee('data-nav="chatbot"', false)
            ->assertDontSee('Pantauan Lereng')
            ->assertSee("location.hash === '#live'", false);  // /#live lama dialihkan ke peta
    }
}
