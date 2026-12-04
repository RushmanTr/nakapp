import { useCallback, useEffect, useRef } from "react";
import { attachSwipe } from "../lib/swipe";

// Fiyat Hesapla sayfası: yayınlanan fiyat aracının (public/fiyat-araci.html) tamamını gömer.
// Aracı güncellemek için public/fiyat-araci.html dosyasını değiştirmek yeterli.
export default function PriceTool({ onSwipe }) {
  const frame = useRef(null);
  const detach = useRef(null);

  // iframe içindeki dokunuşlar ana sayfaya ulaşmaz; kaydırmayı iframe belgesine de bağla.
  const bind = useCallback(() => {
    if (detach.current) detach.current();
    detach.current = null;
    const doc = frame.current && frame.current.contentDocument;
    if (doc && onSwipe) detach.current = attachSwipe(doc, onSwipe);
  }, [onSwipe]);

  useEffect(() => {
    bind();
    return () => { if (detach.current) detach.current(); };
  }, [bind]);

  return (
    <div>
      <iframe
        ref={frame}
        onLoad={bind}
        title="NAKPACK Fiyat Aracı"
        src="/fiyat-araci.html?theme=dark"
        style={{ width: "100%", height: "calc(100vh - 40px)", minHeight: 640, border: "none", borderRadius: 12, background: "#0f1318" }}
      />
    </div>
  );
}
