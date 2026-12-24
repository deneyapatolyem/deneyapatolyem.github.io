/* ============================================================
   ziyaret.js — siteye giriş kaydı (yönetici panelindeki "Siteye girenler")
   ============================================================
   Arda 2026-12-23: "yönetici panelden deneyapatolyem.github.io sitesine
   girenleri görmek için bi bölüm yapabilir misin".
   YALNIZ yayındaki sitede (https) çalışır: file://, yerel sunucu ve testler
   canlı kaydı kirletmesin. Gönderilen: rastgele ziyaret kimliği (sekmeye ait,
   30 dk işlemsiz kalınca yenilenir), cihaz türü (tel/tablet/pc), nereden
   geldiği (NFC menüsü mü), hangi sayfa; giriş yapılmışsa oturum belirteci.
   Hesapsız gelen "Misafir" görünür. Sunucu IP'yi kayda yazmaz (göç 0009).
   Düşerse sessiz: site hiçbir şeyi buna bağlamaz.
   ============================================================ */
(function () {
  'use strict';
  if (location.protocol !== 'https:' || /^(localhost$|127\.|\[)/.test(location.hostname) || navigator.webdriver) return;
  if (!window.Cloud || !window.Cloud.enabled()) return;
  var ANAHTAR = 'ziyaret_v1', ARALIK = 2 * 60 * 1000, YENI = 30 * 60 * 1000;
  var sonGonderim = 0;

  function kim() {
    try { return (window.Learner && window.Learner.isActive() && String((window.Learner.current() || {}).id || '')) || ''; } catch (e) { return ''; }
  }
  function kimlik() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return [].map.call(b, function (x, i) { return ([4, 6, 8, 10].indexOf(i) > -1 ? '-' : '') + (x < 16 ? '0' : '') + x.toString(16); }).join('');
  }
  function kaynak() {
    var r = document.referrer;
    if (!r) return 'dogrudan';
    if (r.indexOf(location.origin + '/menu') === 0) return 'menu';
    return r.indexOf(location.origin + '/') === 0 ? 'dogrudan' : 'baska';
  }
  function cihaz() {
    if (!window.matchMedia || !matchMedia('(pointer: coarse)').matches) return 'pc';
    return Math.min(screen.width, screen.height) < 600 ? 'tel' : 'tablet';
  }
  /* Hesap değişince (ortak bilgisayar) ya da uzun aradan sonra yeni ziyaret; misafir giriş yapınca aynı ziyaret sürer. */
  var bellek = null;
  function ziyaret() {
    var z = bellek, ben = kim(), simdi = Date.now();
    try { z = JSON.parse(sessionStorage.getItem(ANAHTAR)) || z; } catch (e) {}
    if (!z || !z.id || simdi - z.son > YENI || (z.kim && z.kim !== ben)) z = { id: kimlik(), kaynak: kaynak() };
    z.kim = ben; z.son = simdi; bellek = z;
    try { sessionStorage.setItem(ANAHTAR, JSON.stringify(z)); } catch (e) {}
    return z;
  }
  function gonder(yeniSayfa) {
    var z = ziyaret();
    sonGonderim = Date.now();
    window.Cloud.call('ziyaret', {
      ziyaret: z.id, kaynak: z.kaynak, cihaz: cihaz(), yeni_sayfa: yeniSayfa,
      sayfa: (location.pathname.split('/').pop() || 'index.html').toLowerCase(),
      token: z.kim && window.Learner.token ? window.Learner.token() : ''
    }).catch(function () {});
  }
  function buradayim() { if (!document.hidden && Date.now() - sonGonderim >= ARALIK - 1000) gonder(false); }

  setTimeout(function () { gonder(true); }, 1000);   // sayfanın kendi istekleri önce
  setInterval(buradayim, ARALIK);
  document.addEventListener('visibilitychange', buradayim);
})();
