<?php

namespace Tests\Feature;

use App\Models\EvacuationCheckin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Halaman Check-in Warga: rekap publik, form & hapus khusus admin/kader, ada di navbar & Layanan cepat. */
class CheckinPageTest extends TestCase
{
    use RefreshDatabase;

    private function warga(): EvacuationCheckin
    {
        return EvacuationCheckin::create([
            'posko_id' => 'POSKO-01', 'lokasi_posko' => 'Balai Desa Kemiri', 'nama_lengkap' => 'Siti Aminah',
            'asal' => 'Dusun Padusan RT 02', 'usia' => 41, 'kondisi' => 'Luka Ringan',
        ]);
    }

    public function test_guest_sees_full_list_but_no_form(): void
    {
        $this->warga();

        $html = $this->get('/check-in')
            ->assertOk()
            ->assertSee('Check-in Warga di Posko')
            ->assertSee('Siti Aminah')                     // daftar lengkap terlihat publik (sesuai keputusan)
            ->assertSee('Dusun Padusan RT 02')
            ->assertDontSee('id="formCheckin"', false)
            ->assertSee('id="fabCallBtn"', false)
            ->getContent();

        $this->assertDoesNotMatchRegularExpression('/data-hapus="\d+"/', $html);   // tanpa tombol hapus
    }

    public function test_staff_sees_form_and_delete_buttons(): void
    {
        $this->warga();
        $kader = User::factory()->create(['role' => User::ROLE_KADER, 'status' => 'ACTIVE']);

        $html = $this->actingAs($kader)->get('/check-in')
            ->assertOk()
            ->assertSee('id="formCheckin"', false)
            ->getContent();

        $this->assertMatchesRegularExpression('/data-hapus="\d+"/', $html);
    }

    public function test_linked_from_navbar_and_quick_services_and_removed_from_map(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('data-nav="checkin"', false)        // navbar
            ->assertSee('Daftar warga di posko');            // kotak Layanan cepat

        $this->get('/peta-evakuasi')
            ->assertOk()
            ->assertDontSee('id="formCheckin"', false)
            ->assertDontSee('id="bodyTabel"', false);
    }
}
