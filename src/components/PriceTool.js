// Yayınlanan fiyat aracını (public/fiyat-araci.html) tam ekran gömer.
// Aracı güncellemek için public/fiyat-araci.html dosyasını değiştirmek yeterli.
export default function PriceTool() {
  return (
    <iframe
      title="NAKPACK Fiyat Aracı"
      src="/fiyat-araci.html"
      style={{ display: "block", width: "100%", height: "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))", border: "none", background: "#fff" }}
    />
  );
}
