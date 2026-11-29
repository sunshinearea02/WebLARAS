<?php

namespace App\Http\Controllers;

use App\Models\LandscapeAssessment;
use App\Models\SensorNode;
use App\Support\LandscapeGuide;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LandscapeController extends Controller
{
    /** Daftar data lanskap per node (tabel, tanpa form). ?node=ID menyaring satu node. */
    public function index(Request $request)
    {
        // tautan edit lama (/lanskap?edit=ID) diarahkan ke halaman form
        if ($request->filled('edit')) {
            return redirect()->route('lanskap.create', ['edit' => $request->integer('edit')]);
        }

        $semuaNode = SensorNode::orderBy('node_code')->get();
        $desaList  = $semuaNode->pluck('desa')->filter()->unique()->sort()->values();

        $nodeId  = $request->filled('node') ? $request->integer('node') : null;
        $pilihan = $nodeId ? $semuaNode->firstWhere('id', $nodeId) : null;
        // desa terpilih: dari ?desa=, atau ikut desa node yang dipilih
        $desa = $request->filled('desa') ? (string) $request->query('desa') : $pilihan?->desa;

        $entries = LandscapeAssessment::with(['node', 'user'])
            ->when($nodeId, fn ($q) => $q->where('node_id', $nodeId))
            ->when(! $nodeId && $desa, fn ($q) => $q->whereHas('node', fn ($n) => $n->where('desa', $desa)))
            ->latest('updated_at')->get();
        // pilihan node di filter hanya node dari desa terpilih
        $nodes = $desa ? $semuaNode->where('desa', $desa)->values() : $semuaNode;

        return view('lanskap', compact('entries', 'nodes', 'pilihan', 'desaList', 'desa'));
    }

    /** Form isi / edit data lanskap (admin & kader). ?node=ID memilih node, ?edit=ID mengedit data. */
    public function create(Request $request)
    {
        $options = LandscapeAssessment::options();
        $nodes   = SensorNode::orderBy('node_code')->get();
        $editing = $request->filled('edit') ? LandscapeAssessment::findOrFail($request->integer('edit')) : null;
        $nodeAwal = $editing?->node_id ?? ($request->filled('node') ? $request->integer('node') : null);

        return view('lanskap-form', compact('options', 'nodes', 'editing', 'nodeAwal'));
    }

    /**
     * Panduan pengisian data lanskap untuk kader: cara menilai setiap kolom di lapangan.
     */
    public function panduan()
    {
        return view('lanskap-panduan', [
            'fields' => LandscapeGuide::fields(),
            'weights' => LandscapeGuide::weights(),
            'notesChecklist' => LandscapeGuide::notesChecklist(),
            'sources' => LandscapeGuide::sources(),
        ]);
    }

    public function store(Request $request)
    {
        LandscapeAssessment::create($this->validated($request) + [
            'user_id' => $request->user()->id, // pengisi data tercatat otomatis
        ]);

        return redirect()->route('lanskap.index', ['node' => $request->integer('node_id')])->with('success', 'Data lanskap berhasil ditambahkan!');
    }

    public function update(Request $request, $id)
    {
        $entry = LandscapeAssessment::findOrFail($id);
        $entry->update($this->validated($request) + [
            'user_id' => $request->user()->id, // petugas terakhir yang mengubah
        ]);

        return redirect()->route('lanskap.index', ['node' => $entry->node_id])->with('success', 'Data lanskap berhasil diperbarui!');
    }

    public function destroy($id)
    {
        LandscapeAssessment::findOrFail($id)->delete();

        return redirect()->route('lanskap.index')->with('success', 'Data lanskap berhasil dihapus!');
    }

    /**
     * Validasi input form lanskap dan ubah radio "ada / tidak_ada" menjadi boolean.
     */
    private function validated(Request $request): array
    {
        $options = LandscapeAssessment::options();

        $rules = [
            'node_id' => ['required', 'integer', 'exists:sensor_nodes,id'],
            'location_name' => ['required', 'string', 'max:255'],
            'field_notes' => ['nullable', 'string', 'max:5000'],
            'artificial_slope_cutting' => ['nullable', Rule::in(['ada', 'tidak_ada'])],
        ];

        foreach ($options as $field => $choices) {
            $rules[$field] = ['nullable', Rule::in($choices)];
        }

        $data = $request->validate($rules);

        $data['artificial_slope_cutting'] = match ($data['artificial_slope_cutting'] ?? null) {
            'ada' => true,
            'tidak_ada' => false,
            default => null,
        };

        // Pipeline AI di Raspberry Pi mencocokkan survei dengan node lewat sensor_log_id
        // (kode node, mis. NODE-01), jadi kolom ini selalu diisi dari node yang dipilih.
        $data['sensor_log_id'] = SensorNode::find($data['node_id'])->node_code;

        return $data;
    }
}
