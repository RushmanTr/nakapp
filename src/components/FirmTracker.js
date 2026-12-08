import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc, updateDoc, deleteField } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

// Firma Takip: kayıtlar Firestore'da users/{uid} belgesinin "firmalar" alanında tutulur.
const DURUM = ["Yeni", "İletişime geçildi", "Görüşülüyor", "Teklif verildi", "Numune gönderildi", "Onay bekleniyor", "Sipariş alındı", "Olumsuz"];
const ALAN = [["firma", "Firma adı", "text"], ["durum", "Durum", "select"], ["sonraki", "Sonraki adım", "text"], ["takip", "Takip tarihi", "date"], ["yetkili", "Yetkili", "text"], ["telefon", "Telefon / WhatsApp", "tel"], ["eposta", "E-posta", "email"], ["sehir", "Ülke / Şehir", "text"], ["sektor", "Sektör", "text"]];

const input = { width: "100%", padding: 9, borderRadius: 8, border: "1px solid #444", background: "#1A1A1A", color: "#E8E6DF", fontSize: 14 };
const btn = { padding: "9px 14px", borderRadius: 8, border: "none", background: "#D85A30", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap" };
const ghost = { ...btn, background: "#2A2A2A", border: "1px solid #444", color: "#E8E6DF" };
const card = { background: "#242424", border: "1px solid #3A3A3A", borderRadius: 12, padding: 12, marginTop: 10 };
const small = { fontSize: 12, color: "#999", overflowWrap: "anywhere", marginTop: 4 };
const row = { display: "flex", gap: 8, marginTop: 8 };

const bugun = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const gtr = (s) => (s ? s.split("-").reverse().join(".") : "");
const kapali = (f) => f.durum === "Sipariş alındı" || f.durum === "Olumsuz";
const zamani = (f) => !!f.takip && f.takip <= bugun() && !kapali(f);

export default function FirmTracker() {
  const [firmalar, setFirmalar] = useState(null);
  const [hata, setHata] = useState("");
  const [form, setForm] = useState(null);
  const [ara, setAra] = useState("");
  const [filtre, setFiltre] = useState("");
  const [notlar, setNotlar] = useState({});
  const [acik, setAcik] = useState({});
  const [silOnay, setSilOnay] = useState(null);
  const uid = auth.currentUser && auth.currentUser.uid;

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db, "users", uid),
      (snap) => setFirmalar(Object.entries((snap.data() || {}).firmalar || {}).map(([id, v]) => ({ ...v, id }))),
      () => setHata("Kayıtlar okunamadı. Bağlantıyı ve oturumu kontrol edin.")
    );
  }, [uid]);

  const kaydet = (id, veri) => {
    const { id: _atla, ...v } = veri;
    setHata("");
    setDoc(doc(db, "users", uid), { firmalar: { [id]: v } }, { merge: true })
      .catch(() => setHata("Kaydedilemedi. Bağlantıyı ve veritabanı izinlerini kontrol edin."));
  };

  const guncelle = (f, degisen, not) =>
    kaydet(f.id, { ...f, ...degisen, guncel: bugun(), gecmis: [...(f.gecmis || []), { t: bugun(), n: not }] });

  const notEkle = (f) => {
    const n = (notlar[f.id] || "").trim();
    if (!n) return;
    setNotlar({ ...notlar, [f.id]: "" });
    guncelle(f, {}, n);
  };

  const sil = (f) => {
    if (silOnay !== f.id) { setSilOnay(f.id); return; }
    updateDoc(doc(db, "users", uid), { ["firmalar." + f.id]: deleteField() }).catch(() => setHata("Silinemedi."));
    setSilOnay(null);
  };

  const formKaydet = (e) => {
    e.preventDefault();
    const v = { ...form };
    ALAN.forEach(([k]) => { v[k] = (v[k] || "").trim(); });
    if (!v.firma) return;
    const eski = form.id && firmalar.find((f) => f.id === form.id);
    if (!eski) {
      if (firmalar.some((f) => (f.firma || "").toLocaleLowerCase("tr") === v.firma.toLocaleLowerCase("tr"))) {
        setHata("Bu firma listede zaten var. Arama kutusundan bulup güncelleyin.");
        return;
      }
      v.gecmis = [{ t: bugun(), n: (v.not || "").trim() || "Kayıt açıldı (" + v.durum + ")" }];
    } else {
      v.gecmis = [...(eski.gecmis || [])];
      if (eski.durum !== v.durum) v.gecmis.push({ t: bugun(), n: "Durum: " + v.durum });
    }
    delete v.not;
    v.guncel = bugun();
    kaydet(form.id || "f" + Date.now().toString(36), v);
    setForm(null);
  };

  const liste = firmalar || [];
  const q = ara.toLocaleLowerCase("tr");
  const gorunen = liste
    .filter((f) => (filtre === "!" ? zamani(f) : !filtre || f.durum === filtre))
    .filter((f) => !q || [f.firma, f.yetkili, f.sehir, f.sektor, f.telefon, f.eposta].join(" ").toLocaleLowerCase("tr").includes(q))
    .sort((a, b) => {
      const x = (!kapali(a) && a.takip) || "9999";
      const y = (!kapali(b) && b.takip) || "9999";
      return x.localeCompare(y) || (b.guncel || "").localeCompare(a.guncel || "");
    });
  const cipler = [["", "Tümü", liste.length], ["!", "Takip zamanı", liste.filter(zamani).length],
    ...DURUM.map((d) => [d, d, liste.filter((f) => f.durum === d).length])].filter(([k, , n]) => !k || n || filtre === k);

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h2 style={{ fontSize: 20, fontWeight: 500 }}>Firma Takip</h2>
        <button style={btn} disabled={!firmalar} onClick={() => { setHata(""); setForm({ durum: "Yeni" }); }}>+ Yeni firma</button>
      </div>
      {hata && <div style={{ ...card, borderColor: "#BA7517" }}>{hata}</div>}
      {!firmalar && !hata && <div style={small}>Kayıtlar yükleniyor…</div>}

      {form && (
        <form onSubmit={formKaydet} style={card}>
          {ALAN.map(([k, ad, tip]) => (
            <label key={k} style={{ display: "block", fontSize: 12, marginTop: 8 }}>{ad}
              {tip === "select"
                ? <select style={input} value={form[k] || "Yeni"} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>{DURUM.map((d) => <option key={d}>{d}</option>)}</select>
                : <input style={input} type={tip} required={k === "firma"} value={form[k] || ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
            </label>
          ))}
          {!form.id && (
            <label style={{ display: "block", fontSize: 12, marginTop: 8 }}>İlk not
              <textarea style={input} rows={2} value={form.not || ""} onChange={(e) => setForm({ ...form, not: e.target.value })} />
            </label>
          )}
          <div style={row}>
            <button type="submit" style={btn}>Kaydet</button>
            <button type="button" style={ghost} onClick={() => setForm(null)}>Vazgeç</button>
          </div>
        </form>
      )}

      <input style={{ ...input, marginTop: 10 }} type="search" placeholder="Firma, kişi, şehir ara…" value={ara} onChange={(e) => setAra(e.target.value)} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
        {cipler.map(([k, ad, n]) => (
          <button key={ad} style={{ ...(filtre === k ? btn : ghost), padding: "5px 10px", fontSize: 12 }} onClick={() => setFiltre(k)}>{ad} ({n})</button>
        ))}
      </div>

      {firmalar && !gorunen.length && <div style={{ ...small, marginTop: 12 }}>{liste.length ? "Bu filtreye uyan firma yok." : "Henüz firma yok. “+ Yeni firma” ile ekleyin."}</div>}

      {gorunen.map((f) => {
        const g = f.gecmis || [];
        const son = g[g.length - 1];
        return (
          <div key={f.id} style={{ ...card, borderColor: zamani(f) ? "#D85A30" : "#3A3A3A" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <b style={{ fontSize: 16, overflowWrap: "anywhere" }}>{f.firma}</b>
              <select style={{ ...input, width: "auto", maxWidth: "55%" }} value={f.durum || "Yeni"} onChange={(e) => guncelle(f, { durum: e.target.value }, "Durum: " + e.target.value)}>
                {DURUM.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            {(f.takip || f.sonraki) && (
              <div style={{ marginTop: 6, fontSize: 14 }}>
                {f.takip && <b style={{ color: zamani(f) ? "#F0997B" : "inherit" }}>{gtr(f.takip)}{zamani(f) ? " · takip zamanı" : ""} </b>}
                {f.sonraki}
              </div>
            )}
            <div style={small}>{[f.yetkili, f.telefon, f.eposta, f.sehir, f.sektor].filter(Boolean).join(" · ")}</div>
            {son && <div style={small}>Son: {gtr(son.t)} — {son.n}</div>}
            <div style={row}>
              <input style={input} placeholder="Yeni durum notu yaz…" value={notlar[f.id] || ""} onChange={(e) => setNotlar({ ...notlar, [f.id]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && notEkle(f)} />
              <button style={btn} onClick={() => notEkle(f)}>Ekle</button>
            </div>
            <div style={{ ...small, cursor: "pointer", marginTop: 8 }} onClick={() => { setAcik({ ...acik, [f.id]: !acik[f.id] }); setSilOnay(null); }}>
              {acik[f.id] ? "▾" : "▸"} Geçmiş ve düzenle ({g.length})
            </div>
            {acik[f.id] && (
              <div>
                {g.slice().reverse().map((x, i) => <div key={i} style={small}>{gtr(x.t)} — {x.n}</div>)}
                <div style={row}>
                  <button style={ghost} onClick={() => { setHata(""); setForm({ ...f }); window.scrollTo(0, 0); }}>Bilgileri düzenle</button>
                  <button style={ghost} onClick={() => sil(f)}>{silOnay === f.id ? "Emin misiniz? Tekrar dokunun" : "Sil"}</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
