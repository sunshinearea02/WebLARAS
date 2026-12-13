<?php

namespace Tests\Feature;

use App\Models\EvacuationCheckin;
use App\Models\Posko;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Jenis posko (utama / evakuasi): ikon & label, detail posko, check-in, Beranda. */
class PoskoJenisTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::fake(['*' => Http::response([], 500)]);
    }

    private function poskoUtama(): Posko
    {
        return Posko::create(['nama' => 'Balai Desa Kemiri', 'jenis' => 'utama', 'alamat' => 'Jl. Desa Kemiri',
            'latitude' => -7.661, 'longitude' => 112.515, 'keterangan' => 'Buka 24 jam saat siaga', 'aktif' => true]);
    }

    public function test_map_data_has_type_and_checkin_count(): void
    {
        $utama = $this->poskoUtama();
        EvacuationCheckin::create(['posko_id' => (string) $utama->id, 'lokasi_posko' => 'Jl. Desa Kemiri', 'nama_lengkap' => 'Budi',
            'asal' => 'RT 01', 'usia' => 30, 'kondisi' => 'Luka Ringan']);

        $daftar = collect(app(\App\Http\Controllers\EvacuationMapController::class)->getDaftarPosko())->keyBy('nama');
        $this->assertSame('utama', $daftar['Balai Desa Kemiri']['jenis']);
        $this->assertSame(1, $daftar['Balai Desa Kemiri']['warga']);
        $this->assertSame('evakuasi', $daftar['Posko Utara Barat Kemiri']['jenis']);   // posko bawaan config

        $this->get('/peta-evakuasi')
            ->assertOk()
            ->assertSee('/images/icons/posko-utama.svg', false)    // ikon & legenda jenis
            ->assertSee('function poskoPopup', false)              // pop-up detail posko
            ->assertDontSee('posko-medis.svg', false)
            ->assertDontSee('Posko Medis');
    }

    public function test_old_medical_type_falls_back_to_evacuation_and_cannot_be_created(): void
    {
        // Data lama yang masih berjenis "medis" tampil sebagai Posko Evakuasi.
        Posko::create(['nama' => 'Posko Lama', 'jenis' => 'medis', 'alamat' => '-',
            'latitude' => -7.662, 'longitude' => 112.516, 'aktif' => true]);
        $daftar = collect(app(\App\Http\Controllers\EvacuationMapController::class)->getDaftarPosko())->keyBy('nama');
        $this->assertSame('evakuasi', $daftar['Posko Lama']['jenis']);

        $this->assertSame(['utama', 'evakuasi'], array_keys(config('laras.jenis_posko')));

        // Posko baru berjenis "medis" ditolak.
        $kader = User::factory()->create(['role' => User::ROLE_KADER, 'status' => 'ACTIVE']);
        $this->actingAs($kader)->postJson('/posko', ['nama' => 'Posko Medis Baru', 'latitude' => -7.66, 'longitude' => 112.51, 'jenis' => 'medis'])
            ->assertStatus(422)->assertJsonValidationErrors('jenis');
        $this->assertDatabaseMissing('poskos', ['nama' => 'Posko Medis Baru']);
    }

    public function test_checkin_page_and_homepage_show_posko_name_and_type(): void
    {
        $utama = $this->poskoUtama();
        EvacuationCheckin::create(['posko_id' => (string) $utama->id, 'lokasi_posko' => 'Jl. Desa Kemiri', 'nama_lengkap' => 'Budi',
            'asal' => 'RT 01', 'usia' => 30, 'kondisi' => 'Luka Ringan']);

        $this->get('/check-in')
            ->assertOk()
            ->assertSee('Balai Desa Kemiri')     // nama posko, bukan angka id
            ->assertSee('Posko Utama');

        $this->get('/')->assertOk()->assertSee('Posko Utama')->assertSee('Posko Evakuasi')->assertDontSee('Posko Medis');
    }
}
