// Fiyat Hesapla sayfası: yayınlanan fiyat aracının (public/fiyat-araci.html) tamamını gömer.
// Aracı güncellemek için public/fiyat-araci.html dosyasını değiştirmek yeterli.
export default function PriceTool() {
  return (
    <div>
      <iframe
        title="NAKPACK Fiyat Aracı"
        src="/fiyat-araci.html?theme=dark"
        style={{ width: "100%", height: "calc(100vh - 40px)", minHeight: 640, border: "none", borderRadius: 12, background: "#0f1318" }}
      />
    </div>
  );
}
