<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ChatbotPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_chatbot_page_is_public(): void
    {
        $this->get('/tanya-laras')
            ->assertOk()
            ->assertSee('Tanya LARAS')
            ->assertSee('id="chatInput"', false)
            ->assertSee('/api/chatbot', false);
    }

    public function test_side_menu_links_to_chatbot_page(): void
    {
        $this->get('/lanskap')
            ->assertOk()
            ->assertSee(route('chatbot.index'), false);
    }

    public function test_floating_call_and_chat_buttons_on_every_page(): void
    {
        foreach (['/', '/lanskap', '/lanskap/panduan', '/peta-evakuasi', '/data-realtime', '/login'] as $url) {
            $this->get($url)
                ->assertOk()
                ->assertSee('id="fabCallBtn"', false)
                ->assertSee('id="fabChatBtn"', false)
                ->assertSee('tel:112', false)
                ->assertSee('tel:117', false);
        }
    }

    public function test_chatbot_page_hides_floating_chat_but_keeps_call_button(): void
    {
        $this->get('/tanya-laras')
            ->assertOk()
            ->assertSee('id="fabCallBtn"', false)
            ->assertDontSee('id="fabChatBtn"', false);
    }

    public function test_contact_page_follows_bpbd_contacts(): void
    {
        $this->get('/kontak-darurat')
            ->assertOk()
            ->assertSee('Kontak &amp; Alamat', false)
            ->assertSee('https://wa.me/6281231780000', false)
            ->assertSee('https://wa.me/6281332009050', false)
            ->assertSee('Jalan S. Parman No. 55, Waru, Sidoarjo')
            ->assertSee('BPBD Kabupaten Mojokerto')
            ->assertSee('https://web.bpbd.jatimprov.go.id/bpbd-kab-kota/', false);

        // Panel telepon mengambang memakai kontak BPBD dan menautkan ke halaman kontak
        $this->get('/')
            ->assertSee('https://wa.me/6281231780000', false)
            ->assertSee(route('kontak.index'), false)
            ->assertDontSee('99860466', false);
    }

    public function test_education_page_is_public_and_linked_from_menu(): void
    {
        $this->get('/edukasi')
            ->assertOk()
            ->assertSee('Siap Menghadapi Longsor')
            ->assertDontSee('Rujukan:')
            ->assertSee('id="tanda"', false)
            ->assertSee('id="tas"', false)
            ->assertSee('id="fabCallBtn"', false);

        $this->get('/')->assertSee(route('edukasi.index'), false);
    }

    public function test_homepage_is_portal_without_status_card_or_education_section(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('id="beranda"', false)
            ->assertSee('id="layanan"', false)
            ->assertSee('id="fitur"', false)
            ->assertSee('id="panduan"', false)
            ->assertSee('id="urgensi"', false)
            ->assertDontSee('id="edukasi"', false)
            ->assertDontSee('Status lereng saat ini')
            ->assertDontSee('Tentang LARAS')
            ->assertDontSee('id="pantauan"', false)
            ->assertDontSee('id="tentang"', false)
            ->assertDontSee('id="peran"', false)
            ->assertDontSee('id="developers"', false)
            ->assertDontSee('id="kontak-darurat"', false)
            ->assertDontSee('id="chatLog"', false);
    }
}
