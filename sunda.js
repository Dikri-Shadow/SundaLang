#!/usr/bin/env node
// SundaLang MURNI — LOMA SUKABUMI, lain Python, lain transpiler.
// Ieu interpreter asli: Lexer -> Parser (AST) -> Interpreter.
// Teu aya exec/eval kode Python, teu aya terjemahan ka basa séjén.
// Jalan: node sunda.js bahasa.snd
//        node sunda.js
//
// Loma = basa akrab / sapopoé, dipaké ka babaturan sabaya.
// Kata kunci loma Sukabumi (lemesna ditinggalkeun, kecap lila tetep jalan salaku alias):
//   tempo     = tempo / lihat (loma) — lain tinggalikeun (lemes)
//   mun       = lamun / kalau, vérsi pondok Sukabumi
//   teu       = henteu / tidak, vérsi sapopoé
//   nanya     = tanya
//   mimiti    = mimitian / mulai
//   beres     = rengse / selesai
//   lanjut    = lajeng / teruskeun
//   jieun     = gawe / buat (fungsi)
//   euweuh    = kosong / teu aya
//   urang     = aing (loma, lain kasar) / saya, maneh = kamu (loma)
//
//   aya cireng = 2
//   aya baso = 3
//   tempo cireng + baso
//
//   mun cireng > baso mimiti
//     tempo "cireng gede, euy"
//   lain mimiti
//     tempo "baso gede, euy"
//   beres

const fs = require("fs");

// ---------- Lexer ----------
function lexer(sumber) {
  const token = [];
  let i = 0, baris = 1;
  const tambah = (jenis, nilai) => token.push({ jenis, nilai, baris });

  while (i < sumber.length) {
    const c = sumber[i];
    if (c === "\n") { baris++; i++; continue; }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "#") { while (i < sumber.length && sumber[i] !== "\n") i++; continue; }

    // String "..." atawa '...'
    if (c === '"' || c === "'") {
      const kutip = c; i++; let s = "";
      while (i < sumber.length && sumber[i] !== kutip) {
        if (sumber[i] === "\\" && i + 1 < sumber.length) {
          const e = sumber[++i];
          s += e === "n" ? "\n" : e === "t" ? "\t" : e === "r" ? "\r" : e;
          i++; continue;
        }
        s += sumber[i++];
      }
      if (i >= sumber.length) throw new Error(`Kasalahan dina baris ${baris}: string teu ditutup`);
      i++; tambah("STR", s); continue;
    }

    // Angka: 12, 12.5
    if (/[0-9]/.test(c)) {
      let s = "";
      while (i < sumber.length && /[0-9.]/.test(sumber[i])) s += sumber[i++];
      if (s.split(".").length > 2) throw new Error(`Kasalahan dina baris ${baris}: angka teu bener '${s}'`);
      tambah("NUM", parseFloat(s)); continue;
    }

    // Ngaran: hurup / _ , bisa hurup + angka
    if (/[A-Za-z_]/.test(c)) {
      let s = "";
      while (i < sumber.length && /[A-Za-z0-9_]/.test(sumber[i])) s += sumber[i++];
      tambah("IDENT", s); continue;
    }

    // Operator dua karakter heula
    const dua = sumber.slice(i, i + 2);
    if (["==", "!=", "<=", ">="].includes(dua)) { tambah("OP", dua); i += 2; continue; }
    if ("+-*/%()=<>[],".includes(c)) { tambah("OP", c); i++; continue; }

    throw new Error(`Kasalahan dina baris ${baris}: karakter teu dikenal '${c}'`);
  }
  tambah("EOF", null);
  return token;
}

// ---------- Parser (jadi AST) ----------
class Parser {
  constructor(token) { this.t = token; this.pos = 0; }
  ayeuna() { return this.t[this.pos]; }
  salajengna() { return this.t[this.pos + 1]; }
  maju() { return this.t[this.pos++]; }
  cocog(nilai) { const a = this.ayeuna(); return (a.jenis === "IDENT" || a.jenis === "OP") && a.nilai === nilai; }
  hareup(nilai) { if (!this.cocog(nilai)) throw new Error(`Kasalahan dina baris ${this.ayeuna().baris}: diharepkeun '${nilai}', kapanggih '${this.ayeuna().nilai}'`); this.maju(); }
  // lamun token ayeuna IDENT kalawan nilai ieu?
  kecap(nilai) { const a = this.ayeuna(); return a.jenis === "IDENT" && a.nilai === nilai; }
  kecapSalahSahiji(...daptar) { const a = this.ayeuna(); return a.jenis === "IDENT" && daptar.includes(a.nilai); }
  // Blok loma: mimiti / mimitian, ditutup ku beres / rengse
  hareupMimiti() { if (!this.kecapSalahSahiji("mimiti", "mimitian")) throw new Error(`Kasalahan dina baris ${this.ayeuna().baris}: diharepkeun 'mimiti', kapanggih '${this.ayeuna().nilai}'`); this.maju(); }
  hareupBeres() { if (!this.kecapSalahSahiji("beres", "rengse")) throw new Error(`Kasalahan dina baris ${this.ayeuna().baris}: diharepkeun 'beres', kapanggih '${this.ayeuna().nilai}'`); this.maju(); }
  isKecapBlok() { return this.kecapSalahSahiji("beres", "rengse") || this.kecap("lain") || this.ayeuna().jenis === "EOF"; }

  program() {
    const badan = [];
    while (this.ayeuna().jenis !== "EOF") badan.push(this.pernyataan());
    return { jenis: "Program", badan };
  }

  blok() {
    const badan = [];
    while (!this.isKecapBlok()) badan.push(this.pernyataan());
    return badan;
  }

  pernyataan() {
    const a = this.ayeuna();
    if (a.jenis !== "IDENT") {
      // Ekspresi salaku pernyataan, misal: 2 + 3
      const e = this.ekspresi();
      return { jenis: "Ekspresi", ekspresi: e, baris: a.baris };
    }
    switch (a.nilai) {
      case "aya": {
        this.maju();
        const ngaran = this.maju();
        if (ngaran.jenis !== "IDENT") throw new Error(`Kasalahan dina baris ${a.baris}: sanggeus 'aya' kudu ngaran variabel`);
        let nilai = { jenis: "Kosong", baris: a.baris };
        if (this.cocog("=")) { this.maju(); nilai = this.ekspresi(); }
        return { jenis: "Aya", ngaran: ngaran.nilai, nilai, baris: a.baris };
      }
      case "tempo": case "tinggalikeun": case "tulis": {
        this.maju();
        const arg = [];
        // tempo (tanpa argumen) -> baris kosong
        if (!this.isKecapBlok() && !this.cocog(")") && this.ayeuna().jenis !== "EOF") {
          arg.push(this.ekspresi());
          while (this.cocog(",")) { this.maju(); arg.push(this.ekspresi()); }
        }
        return { jenis: "Tinggalikeun", arg, baris: a.baris };
      }
      case "nanya": case "tanya": {
        // nanya(...) salaku pernyataan jarang, tapi dirojong via ekspresi
        const e = this.ekspresi();
        return { jenis: "Ekspresi", ekspresi: e, baris: a.baris };
      }
      case "mun": case "lamun": return this.lamun();
      case "salila": {
        this.maju();
        const syarat = this.ekspresi();
        this.hareupMimiti();
        const badan = this.blok();
        this.hareupBeres();
        return { jenis: "Salila", syarat, badan, baris: a.baris };
      }
      case "keur": {
        this.maju();
        const ngaran = this.maju();
        if (ngaran.jenis !== "IDENT") throw new Error(`Kasalahan dina baris ${a.baris}: sanggeus 'keur' kudu ngaran`);
        this.hareup("dina");
        const daptar = this.ekspresi();
        this.hareupMimiti();
        const badan = this.blok();
        this.hareupBeres();
        return { jenis: "Keur", ngaran: ngaran.nilai, daptar, badan, baris: a.baris };
      }
      case "jieun": case "gawe": {
        this.maju();
        const ngaran = this.maju();
        if (ngaran.jenis !== "IDENT") throw new Error(`Kasalahan dina baris ${a.baris}: sanggeus 'jieun' kudu ngaran fungsi`);
        this.hareup("(");
        const param = [];
        if (!this.cocog(")")) {
          param.push(this.maju().nilai);
          while (this.cocog(",")) { this.maju(); param.push(this.maju().nilai); }
        }
        this.hareup(")");
        this.hareupMimiti();
        const badan = this.blok();
        this.hareupBeres();
        return { jenis: "Gawe", ngaran: ngaran.nilai, param, badan, baris: a.baris };
      }
      case "balik": {
        this.maju();
        let nilai = { jenis: "Kosong", baris: a.baris };
        if (!this.isKecapBlok()) nilai = this.ekspresi();
        return { jenis: "Balik", nilai, baris: a.baris };
      }
      case "eureun": case "berenti": this.maju(); return { jenis: "Eureun", baris: a.baris };
      case "lanjut": case "lajeng": this.maju(); return { jenis: "Lajeng", baris: a.baris };
      case "pake": {
        // pake ... dirojong salaku no-op, sangkan file lila teu pegat.
        // Di versi murni, modul bawaan geus aya: acak, panjang, jsb.
        this.maju();
        if (this.ayeuna().jenis === "IDENT") this.maju();
        return { jenis: "Pake", baris: a.baris };
      }
      default: {
        // Penugasan: ngaran = ekspresi
        if (this.salajengna() && this.salajengna().jenis === "OP" && this.salajengna().nilai === "=") {
          const ngaran = this.maju().nilai;
          this.maju(); // =
          return { jenis: "Tugaskeun", ngaran, nilai: this.ekspresi(), baris: a.baris };
        }
        const e = this.ekspresi();
        return { jenis: "Ekspresi", ekspresi: e, baris: a.baris };
      }
    }
  }

  lamun() {
    const awal = this.ayeuna();
    this.maju(); // mun / lamun
    const syarat = this.ekspresi();
    this.hareupMimiti();
    const mangka = this.blok();
    let lain = null;
    // lain mun ... = elif, lain mimiti ... = else.
    // Hiji 'beres' di tungtung nutup sakabéh ranté mun.
    if (this.kecap("lain")) {
      this.maju();
      if (this.kecapSalahSahiji("mun", "lamun")) {
        lain = [this.lamun()];
        return { jenis: "Lamun", syarat, mangka, lain, baris: awal.baris };
      }
      this.hareupMimiti();
      lain = this.blok();
      this.hareupBeres();
      return { jenis: "Lamun", syarat, mangka, lain, baris: awal.baris };
    }
    this.hareupBeres();
    return { jenis: "Lamun", syarat, mangka, lain, baris: awal.baris };
  }

  // Ekspresi, dumasar prioritas: atawa < jeung < banding < tambah < kali < unary < primer
  ekspresi() { return this.atawa(); }
  atawa() {
    let kiri = this.jeung();
    while (this.kecap("atawa")) { this.maju(); kiri = { jenis: "BinOp", op: "atawa", kiri, kanan: this.jeung(), baris: kiri.baris }; }
    return kiri;
  }
  jeung() {
    let kiri = this.banding();
    while (this.kecap("jeung")) { this.maju(); kiri = { jenis: "BinOp", op: "jeung", kiri, kanan: this.banding(), baris: kiri.baris }; }
    return kiri;
  }
  banding() {
    let kiri = this.tambah();
    while (this.ayeuna().jenis === "OP" && ["==", "!=", "<", "<=", ">", ">="].includes(this.ayeuna().nilai)) {
      const op = this.maju().nilai;
      kiri = { jenis: "BinOp", op, kiri, kanan: this.tambah(), baris: kiri.baris };
    }
    return kiri;
  }
  tambah() {
    let kiri = this.kali();
    while (this.ayeuna().jenis === "OP" && ["+", "-"].includes(this.ayeuna().nilai)) {
      const op = this.maju().nilai;
      kiri = { jenis: "BinOp", op, kiri, kanan: this.kali(), baris: kiri.baris };
    }
    return kiri;
  }
  kali() {
    let kiri = this.unary();
    while (this.ayeuna().jenis === "OP" && ["*", "/", "%"].includes(this.ayeuna().nilai)) {
      const op = this.maju().nilai;
      kiri = { jenis: "BinOp", op, kiri, kanan: this.unary(), baris: kiri.baris };
    }
    return kiri;
  }
  unary() {
    const a = this.ayeuna();
    if (this.cocog("-")) { this.maju(); return { jenis: "Unary", op: "-", nilai: this.unary(), baris: a.baris }; }
    if (this.kecap("henteu") || this.kecap("teu")) { this.maju(); return { jenis: "Unary", op: "henteu", nilai: this.unary(), baris: a.baris }; }
    return this.primer();
  }
  primer() {
    const a = this.maju();
    if (a.jenis === "NUM") return { jenis: "Angka", nilai: a.nilai, baris: a.baris };
    if (a.jenis === "STR") return { jenis: "Tulisan", nilai: a.nilai, baris: a.baris };
    if (a.jenis === "OP" && a.nilai === "(") {
      const e = this.ekspresi(); this.hareup(")"); return e;
    }
    if (a.jenis === "OP" && a.nilai === "[") {
      const unsur = [];
      if (!this.cocog("]")) {
        unsur.push(this.ekspresi());
        while (this.cocog(",")) { this.maju(); unsur.push(this.ekspresi()); }
      }
      this.hareup("]");
      return { jenis: "Daptar", unsur, baris: a.baris };
    }
    if (a.jenis === "IDENT") {
      if (a.nilai === "bener") return { jenis: "Bener", baris: a.baris };
      if (a.nilai === "salah") return { jenis: "Salah", baris: a.baris };
      if (a.nilai === "kosong" || a.nilai === "euweuh") return { jenis: "Kosong", baris: a.baris };
      // Panggilan fungsi: ngaran(arg, ...)
      if (this.cocog("(")) {
        this.maju();
        const arg = [];
        if (!this.cocog(")")) {
          arg.push(this.ekspresi());
          while (this.cocog(",")) { this.maju(); arg.push(this.ekspresi()); }
        }
        this.hareup(")");
        return { jenis: "Panggil", ngaran: a.nilai, arg, baris: a.baris };
      }
      // Indeks: ngaran[0]
      let node = { jenis: "Variabel", ngaran: a.nilai, baris: a.baris };
      while (this.cocog("[")) {
        this.maju();
        const indeks = this.ekspresi();
        this.hareup("]");
        node = { jenis: "Indeks", dasar: node, indeks, baris: a.baris };
      }
      return node;
    }
    throw new Error(`Kasalahan dina baris ${a.baris}: ekspresi teu bener, kapanggih '${a.nilai}'`);
  }
}

// ---------- Interpreter ----------
class Balik extends Error { constructor(nilai) { super("balik"); this.nilai = nilai; } }
class Eureun extends Error {}
class Lajeng extends Error {}

class Lingkungan {
  constructor(indung = null) { this.vars = new Map(); this.indung = indung; }
  hartikeun(ngaran, nilai) { this.vars.set(ngaran, nilai); }
  tugaskeun(ngaran, nilai) {
    if (this.vars.has(ngaran)) { this.vars.set(ngaran, nilai); return; }
    if (this.indung) { this.indung.tugaskeun(ngaran, nilai); return; }
    this.vars.set(ngaran, nilai);
  }
  pilari(ngaran, baris) {
    if (this.vars.has(ngaran)) return this.vars.get(ngaran);
    if (this.indung) return this.indung.pilari(ngaran, baris);
    throw new Error(`Kasalahan dina baris ${baris}: ngaran '${ngaran}' teu kapanggih`);
  }
}

// Baca hiji baris ti stdin. Balik null lamun input geus beres (EOF)
// saméméh aya karakter naon waé — béda jeung baris kosong (""), sangkan
// program interaktif teu muter salamina waktu stdin ditutup / pipana béak.
function bacaBaris() {
  let s = "";
  let ayaKarakter = false;
  const buf = Buffer.alloc(1);
  for (;;) {
    let n = 0;
    try { n = fs.readSync(0, buf, 0, 1, null); } catch { break; }
    if (n === 0) break;
    const ch = buf.toString("utf8");
    if (ch === "\n") return s;
    ayaKarakter = true;
    if (ch !== "\r") s += ch;
  }
  return ayaKarakter ? s : null;
}

function format(nilai) {
  if (nilai === null || nilai === undefined) return "euweuh";
  if (nilai === true) return "bener";
  if (nilai === false) return "salah";
  if (Array.isArray(nilai)) return "[" + nilai.map(format).join(", ") + "]";
  return String(nilai);
}

function lingkunganGlobal() {
  const g = new Lingkungan();
  const tulis = (...arg) => { console.log(arg.map(format).join(" ")); return null; };
  // Loma Sukabumi jadi ngaran utama, nu lila jadi alias.
  g.hartikeun("tempo", tulis);
  g.hartikeun("tinggalikeun", tulis);
  g.hartikeun("tulis", tulis);
  const nanya = (prompt) => {
    process.stdout.write(format(prompt ?? ""));
    const jawaban = bacaBaris();
    if (jawaban === null) throw new Error("Kasalahan: input geus beres (EOF), teu aya jawaban deui");
    return jawaban;
  };
  g.hartikeun("nanya", nanya);
  g.hartikeun("tanya", nanya);
  g.hartikeun("panjang", (x) => (typeof x === "string" || Array.isArray(x) ? x.length : (() => { throw new Error("panjang ukur keur tulisan atawa daptar"); })()));
  g.hartikeun("tulisan", (x) => format(x));
  const wilangan = (x) => { const n = Number(x); if (Number.isNaN(n)) throw new Error(`wilangan teu bener: ${format(x)}`); return Math.trunc(n); };
  g.hartikeun("angka", wilangan);
  g.hartikeun("wilangan", wilangan);
  g.hartikeun("desimal", (x) => Number(x));
  g.hartikeun("daptar", (...x) => [...x]);
  g.hartikeun("acak", (a, b) => {
    if (b === undefined) return Math.floor(Math.random() * a);
    return Math.floor(Math.random() * (b - a + 1)) + a;
  });
  return g;
}

function beneran(nilai) { return nilai !== false && nilai !== null && nilai !== 0 && nilai !== ""; }

function evaluasi(node, ling) {
  switch (node.jenis) {
    case "Angka": return node.nilai;
    case "Tulisan": return node.nilai;
    case "Bener": return true;
    case "Salah": return false;
    case "Kosong": return null;
    case "Daptar": return node.unsur.map((u) => evaluasi(u, ling));
    case "Variabel": return ling.pilari(node.ngaran, node.baris);
    case "Indeks": {
      const dasar = evaluasi(node.dasar, ling);
      const idx = evaluasi(node.indeks, ling);
      return dasar[idx];
    }
    case "Unary": {
      const v = evaluasi(node.nilai, ling);
      if (node.op === "-") return -v;
      return !beneran(v);
    }
    case "BinOp": {
      if (node.op === "jeung") {
        const k = evaluasi(node.kiri, ling);
        return beneran(k) ? evaluasi(node.kanan, ling) : k;
      }
      if (node.op === "atawa") {
        const k = evaluasi(node.kiri, ling);
        return beneran(k) ? k : evaluasi(node.kanan, ling);
      }
      const k = evaluasi(node.kiri, ling);
      const n = evaluasi(node.kanan, ling);
      switch (node.op) {
        case "+": return (typeof k === "string" || typeof n === "string") ? format(k) + format(n) : k + n;
        case "-": return k - n;
        case "*": return k * n;
        case "/": if (n === 0) throw new Error(`Kasalahan dina baris ${node.baris}: teu bisa dibagi ku nol`); return k / n;
        case "%": return k % n;
        case "==": return k === n;
        case "!=": return k !== n;
        case "<": return k < n;
        case "<=": return k <= n;
        case ">": return k > n;
        case ">=": return k >= n;
      }
      throw new Error(`Kasalahan dina baris ${node.baris}: operator '${node.op}' teu dikenal`);
    }
    case "Panggil": {
      const fn = ling.pilari(node.ngaran, node.baris);
      const arg = node.arg.map((a) => evaluasi(a, ling));
      if (typeof fn === "function") return fn(...arg);
      if (fn && fn.jenis === "Fungsi") {
        if (arg.length !== fn.param.length) throw new Error(`Kasalahan dina baris ${node.baris}: fungsi '${node.ngaran}' butuh ${fn.param.length} argumen, dibéré ${arg.length}`);
        const lokal = new Lingkungan(fn.tutup);
        fn.param.forEach((p, i) => lokal.hartikeun(p, arg[i]));
        try { jalankeunBlok(fn.badan, lokal); } catch (e) { if (e instanceof Balik) return e.nilai; throw e; }
        return null;
      }
      throw new Error(`Kasalahan dina baris ${node.baris}: '${node.ngaran}' lain fungsi`);
    }
    default: throw new Error(`Kasalahan dina baris ${node.baris}: ekspresi '${node.jenis}' teu dirojong`);
  }
}

function jalankeunBlok(badan, ling) {
  for (const stmt of badan) jalankeunPernyataan(stmt, ling);
}

function jalankeunPernyataan(stmt, ling) {
  switch (stmt.jenis) {
    case "Aya": ling.hartikeun(stmt.ngaran, evaluasi(stmt.nilai, ling)); return;
    case "Tugaskeun": ling.tugaskeun(stmt.ngaran, evaluasi(stmt.nilai, ling)); return;
    case "Tinggalikeun": {
      const arg = stmt.arg.map((a) => evaluasi(a, ling));
      console.log(arg.map(format).join(" "));
      return;
    }
    case "Ekspresi": evaluasi(stmt.ekspresi, ling); return;
    case "Pake": return;
    case "Lamun": {
      if (beneran(evaluasi(stmt.syarat, ling))) { jalankeunBlok(stmt.mangka, ling); return; }
      if (stmt.lain) jalankeunBlok(stmt.lain, ling);
      return;
    }
    case "Salila":
      while (beneran(evaluasi(stmt.syarat, ling))) {
        try { jalankeunBlok(stmt.badan, ling); }
        catch (e) { if (e instanceof Eureun) break; if (e instanceof Lajeng) continue; throw e; }
      }
      return;
    case "Keur": {
      const daptar = evaluasi(stmt.daptar, ling);
      if (!Array.isArray(daptar) && typeof daptar !== "string") throw new Error(`Kasalahan dina baris ${stmt.baris}: 'keur' butuh daptar atawa tulisan`);
      for (const nilai of daptar) {
        ling.hartikeun(stmt.ngaran, nilai);
        try { jalankeunBlok(stmt.badan, ling); }
        catch (e) { if (e instanceof Eureun) break; if (e instanceof Lajeng) continue; throw e; }
      }
      return;
    }
    case "Gawe":
      ling.hartikeun(stmt.ngaran, { jenis: "Fungsi", ngaran: stmt.ngaran, param: stmt.param, badan: stmt.badan, tutup: ling });
      return;
    case "Balik": throw new Balik(evaluasi(stmt.nilai, ling));
    case "Eureun": throw new Eureun();
    case "Lajeng": throw new Lajeng();
    default: throw new Error(`Kasalahan dina baris ${stmt.baris}: pernyataan '${stmt.jenis}' teu dirojong`);
  }
}

function jalankeun(sumber) {
  const token = lexer(sumber);
  const ast = new Parser(token).program();
  jalankeunBlok(ast.badan, lingkunganGlobal());
}

// ---------- Utama ----------
if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    // REPL sederhana
    const readline = require("readline");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "euy> " });
    const ling = lingkunganGlobal();
    let blok = [];
    console.log("SundaLang loma Sukabumi, euy — ketik 'beres' pikeun kaluar.");
    rl.prompt();
    rl.on("line", (baris) => {
      if (!blok.length && (baris.trim() === "beres" || baris.trim() === "eureun")) { rl.close(); return; }
      blok.push(baris);
      const tungtung = baris.trim();
      if (tungtung.endsWith("mimiti") || tungtung.endsWith("mimitian") || blok.length > 1) {
        if (tungtung === "beres" || tungtung === "rengse" || tungtung === "") {
          try { jalankeunBlok(new Parser(lexer(blok.join("\n"))).program().badan, ling); }
          catch (e) { console.error(e.message); }
          blok = [];
        }
        rl.prompt(); return;
      }
      try { jalankeunBlok(new Parser(lexer(blok.join("\n"))).program().badan, ling); }
      catch (e) { console.error(e.message); }
      blok = [];
      rl.prompt();
    });
  } else if (file === "--help" || file === "-h" || file === "--tulung") {
    console.log("Paké: sunda x.snd");
    console.log("  sunda bahasa.snd   # jalankeun file .snd");
    console.log("  sunda              # REPL, prompt 'euy> ', ketik 'beres' pikeun kaluar");
    console.log("File .sunda ogé bisa, euy.");
  } else {
    if (!fs.existsSync(file)) {
      console.error(`Kasalahan, euy: file '${file}' teu kapanggih.`);
      process.exit(1);
    }
    try {
      jalankeun(fs.readFileSync(file, "utf-8"));
    } catch (e) {
      console.error(e.message);
      process.exit(1);
    }
  }
}

module.exports = { lexer, Parser, jalankeun };
