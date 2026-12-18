// Tes SundaLang — jalan: node --test tes/sunda.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const akar = path.join(__dirname, "..");
const interpreter = path.join(akar, "sunda.js");

function jalankeunFile(file, input = "") {
  return spawnSync(process.execPath, [interpreter, file], {
    input,
    encoding: "utf8",
    timeout: 5000,
  });
}

function jalankeunKode(kode, input = "") {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sunda-")), "tes.snd");
  fs.writeFileSync(file, kode);
  return jalankeunFile(file, input);
}

test("bahasa.snd ngahasilkeun 5", () => {
  const hasil = jalankeunFile(path.join(akar, "bahasa.snd"));
  assert.equal(hasil.status, 0, hasil.stderr);
  assert.equal(hasil.stdout.trim(), "5");
});

test("contoh non-interaktif kabéh jalan", () => {
  const conto = [
    "01-wilujeng.snd",
    "02-variabel.snd",
    "03-lamun.snd",
    "04-pengulangan.snd",
    "05-gawe.snd",
    "08-aya-tinggalikeun.snd",
  ];
  for (const ngaran of conto) {
    const hasil = jalankeunFile(path.join(akar, "contoh", ngaran));
    assert.equal(hasil.status, 0, `${ngaran}: ${hasil.stderr}`);
    assert.ok(hasil.stdout.trim().length > 0, `${ngaran} teu ngaluarkeun nanaon`);
  }
});

test("kalkulator maca dua angka ti stdin", () => {
  const hasil = jalankeunFile(path.join(akar, "contoh", "06-kalkulator.snd"), "7\n2\n");
  assert.equal(hasil.status, 0, hasil.stderr);
  assert.match(hasil.stdout, /Tambah: 9/);
  assert.match(hasil.stdout, /Bagi: 3\.5/);
});

test("nanya dina EOF eureun kalawan kasalahan, lain muter salamina", () => {
  // Saméméhna stdin kosong nyieun wilangan("") jadi 0 tuluy loop teu eureun.
  const hasil = jalankeunFile(path.join(akar, "contoh", "07-tebak-angka.snd"), "");
  assert.equal(hasil.status, 1);
  assert.match(hasil.stderr, /input geus beres \(EOF\)/);
});

test("baris kosong lain EOF: jawaban kosong tetep ditarima", () => {
  const hasil = jalankeunKode('aya jawaban = nanya("Ngaran: ")\ntempo "[" + jawaban + "]"\n', "\n");
  assert.equal(hasil.status, 0, hasil.stderr);
  assert.match(hasil.stdout, /\[\]/);
});

test("jawaban panungtung tanpa newline tetep kabaca", () => {
  const hasil = jalankeunKode('tempo nanya("Ngaran: ")\n', "euy");
  assert.equal(hasil.status, 0, hasil.stderr);
  assert.match(hasil.stdout, /euy/);
});

test("dibagi ku nol jadi kasalahan anu jelas", () => {
  const hasil = jalankeunKode("tempo 1 / 0\n");
  assert.equal(hasil.status, 1);
  assert.match(hasil.stderr, /teu bisa dibagi ku nol/);
});
