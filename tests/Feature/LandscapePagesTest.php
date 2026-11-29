<?php

namespace Tests\Feature;

use App\Models\LandscapeAssessment;
use App\Models\SensorNode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Data Lanskap: halaman tabel (tanpa form), halaman form terpisah, dan tombol di pop-up peta untuk petugas. */
class LandscapePagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::fake(['*' => Http::response([], 500)]);
    }

    private function kader(): User
    {
        return User::factory()->create(['role' => User::ROLE_KADER, 'status' => 'ACTIVE']);
    }

    private function node(): SensorNode
    {
        return SensorNode::create(['node_code' => 'NODE-01', 'node_name' => 'Node 1', 'desa' => 'Kemiri', 'status' => 'ACTIVE',
            'latitude' => -7.674, 'longitude' => 112.516]);
    }

    public function test_index_shows_table_without_form(): void
    {
        $node = $this->node();
        $kader = $this->kader();
        LandscapeAssessment::create(['node_id' => $node->id, 'user_id' => $kader->id, 'location_name' => 'Lereng Utara Kemiri',
            'soil_type' => 'Tanah liat', 'sensor_log_id' => 'NODE-01']);

        $this->actingAs($kader)->get('/lanskap')
            ->assertOk()
            ->assertSee('Lereng Utara Kemiri')
            ->assertSee('Tanah liat')
            ->assertSee(route('lanskap.create'), false)        // tombol "Isi data lanskap"
            ->assertDontSee('name="location_name"', false);    // form tidak ada di halaman ini

        $this->get('/lanskap?node=' . $node->id)->assertOk()->assertSee('Lereng Utara Kemiri');
    }

    public function test_index_can_be_filtered_by_desa(): void
    {
        $kader = $this->kader();
        $kemiri = $this->node();
        $pacet = SensorNode::create(['node_code' => 'NODE-03', 'node_name' => 'Node 3', 'desa' => 'Pacet', 'status' => 'ACTIVE',
            'latitude' => -7.67, 'longitude' => 112.52]);
        LandscapeAssessment::create(['node_id' => $kemiri->id, 'user_id' => $kader->id, 'location_name' => 'Lereng Kemiri', 'sensor_log_id' => 'NODE-01']);
        LandscapeAssessment::create(['node_id' => $pacet->id, 'user_id' => $kader->id, 'location_name' => 'Tebing Pacet', 'sensor_log_id' => 'NODE-03']);

        $this->actingAs($kader)->get('/lanskap')
            ->assertOk()
            ->assertSee('Semua desa')
            ->assertSee(route('lanskap.index', ['desa' => 'Pacet']), false)   // tombol desa
            ->assertSee('Lereng Kemiri')
            ->assertSee('Tebing Pacet');

        $this->actingAs($kader)->get('/lanskap?desa=Pacet')
            ->assertOk()
            ->assertSee('Data lanskap Desa Pacet')
            ->assertSee('Tebing Pacet')
            ->assertDontSee('Lereng Kemiri');
    }

    public function test_form_page_is_staff_only_and_preselects_node(): void
    {
        $node = $this->node();

        $this->get('/lanskap/isi')->assertRedirect(route('login'));

        $this->actingAs($this->kader())->get('/lanskap/isi?node=' . $node->id)
            ->assertOk()
            ->assertSee('Isi Data Lanskap')
            ->assertSee('name="location_name"', false)
            ->assertSee('Identitas Lokasi')
            ->assertSee('Kondisi Fisik Lereng')
            ->assertSeeInOrder(['value="' . $node->id . '"', 'selected'], false);
    }

    public function test_old_edit_link_redirects_to_form_and_store_returns_to_node(): void
    {
        $node = $this->node();
        $kader = $this->kader();
        $entry = LandscapeAssessment::create(['node_id' => $node->id, 'user_id' => $kader->id, 'location_name' => 'Lereng A', 'sensor_log_id' => 'NODE-01']);

        $this->actingAs($kader)->get('/lanskap?edit=' . $entry->id)
            ->assertRedirect(route('lanskap.create', ['edit' => $entry->id]));

        $this->actingAs($kader)->post('/lanskap', ['node_id' => $node->id, 'location_name' => 'Lereng B'])
            ->assertRedirect(route('lanskap.index', ['node' => $node->id]));
    }

    public function test_map_popup_offers_landscape_buttons_only_for_staff(): void
    {
        $this->node();

        $this->get('/peta-evakuasi')->assertOk()->assertSee('IS_PETUGAS = false', false);
        $this->actingAs($this->kader())->get('/peta-evakuasi')
            ->assertOk()
            ->assertSee('IS_PETUGAS = true', false)
            ->assertSee('Isi data lanskap', false)
            ->assertSee('Detail lanskap', false);
    }
}
