/* GİRİŞ GÖSTERİSİ "Işık yanınca" (Arda 2026-12-23: "nfc menüde deneyap atölyem sitesine girerken hesabımız giriş yapılmış olsa bile
   deneyap atölyem yazısı ve animasyonu olsun, daha güzel, gerçekçi, geçişli").

   Kart sitenin kremi masaya oturur, RGB LED'i yanar, "Deneyap Atölyem" harfleri masadan yükselir; ışık büyüyüp ekranı doldurur, altından
   sayfa çıkar, yazı uçup sayfanın başlığına (hesap yoksa giriş kartının etiketine) oturur. Film Blender'dan:
   Deneyap Atölyem\giris-gosterisi\sahne.py → assets/img/giris/gosteri-{dik,yatay}.mp4.

   NE ZAMAN: NFC menüsünden gelince HER SEFERİNDE (oturum açık olsa da; sayfayı yenilemek ya da geri gelmek saymaz) ve hesabı
   olmayanın sekmedeki ilk girişinde (eskiden learner-ui.js girisGosterisi oynardı; o, film yüklenemeyen sayfalarda duruyor).
   Kapalı: reduced-motion, ?motion=off, otomasyon (?motion=on açar). ?menu=1 menüden gelmiş gibi davranır (yerelde bakmak için).
   Dokunmak ya da bir tuş hemen geçirir.

   <head>'de, tema.js'ten sonra ve SENKRON yüklenir: ilk karede site değil sahne görünsün. */
(function () {
  'use strict';
  var kok = document.documentElement, q = new URLSearchParams(location.search), ANAHTAR = 'deneyap-giris-gosterisi';
  var RENK = ['#D6273A', '#D6273A'], YOL = 'assets/img/giris/';
  /* RENK: filmdeki yazının rengi, kelime kelime (Arda 2026-12-24: zemin sitenin kremi, yazının ikisi de kırmızı).
     giris-gosterisi/{dik,yatay}.json: LED'in ve kelimelerin (taban çizgisi, sol-sağ uç) filmdeki yeri, 0..1. */
  var FILM = {
    dik: /*DIK*/{"en":1080,"boy":1920,"led":[0.4963,0.2991],"kelime":[{"s":"Deneyap","sol":[0.1173,0.6277],"sag":[0.8827,0.6277]},{"s":"Atölyem","sol":[0.135,0.7687],"sag":[0.865,0.7687]}]}/*DIK*/,
    yatay: /*YATAY*/{"en":1920,"boy":1080,"led":[0.2396,0.5202],"kelime":[{"s":"Deneyap","sol":[0.4146,0.4578],"sag":[0.8451,0.4578]},{"s":"Atölyem","sol":[0.4246,0.7045],"sag":[0.8352,0.7045]}]}/*YATAY*/
  };
  var GEC_ANI = 3.87;     // sn: ışık bu anda büyümeye başlar (film 4,2 sn)
  var BEKLE = 2600;       // ms: film bu sürede başlamazsa sade hâli oynar

  function menuden() {
    if (q.get('menu') === '1') return true;
    try {
      var n = performance.getEntriesByType('navigation')[0];
      if (n && n.type !== 'navigate') return false;
      var r = new URL(document.referrer);
      return r.origin === location.origin && /^\/menu(\/|$)/.test(r.pathname);
    } catch (e) { return false; }
  }
  function ilkGiris() {   // tema.js oturum yoksa kapi-bekliyor koyar
    try { return kok.classList.contains('kapi-bekliyor') && !sessionStorage.getItem(ANAHTAR); } catch (e) { return false; }
  }
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (q.get('motion') === 'off' || (navigator.webdriver && q.get('motion') !== 'on')) return;
  if (!Element.prototype.animate || !(menuden() || ilkGiris())) return;
  try { sessionStorage.setItem(ANAHTAR, '1'); } catch (e) {}

  var F = FILM[innerWidth > innerHeight ? 'yatay' : 'dik'], ad = innerWidth > innerHeight ? 'yatay' : 'dik';
  function el(t, s, ebe) { var e = document.createElement(t); e.className = s; if (ebe) ebe.appendChild(e); return e; }
  var sahne = el('div', 'gg'); sahne.setAttribute('aria-hidden', 'true');
  var kart = el('img', 'gg-kart', sahne); kart.alt = ''; kart.src = YOL + 'gosteri-kart.webp';
  var film = el('video', 'gg-film', sahne);
  film.muted = true; film.playsInline = true; film.setAttribute('muted', ''); film.setAttribute('playsinline', ''); film.preload = 'auto'; film.disablePictureInPicture = true;
  film.src = YOL + 'gosteri-' + ad + '.mp4';
  var isik = el('div', 'gg-isik', sahne);
  var kelimeler = F.kelime.map(function (k, i) { var e = el('span', 'gg-kelime', sahne); e.textContent = k.s; e.style.color = RENK[i]; return e; });
  kok.classList.add('gg-suruyor');
  kok.appendChild(sahne);
  if (document.fonts && document.fonts.load) { try { document.fonts.load('800 40px "Baloo 2"', 'Deneyap Atölyem'); } catch (e) {} }

  var basladi = false, gecti = false, yedek = setTimeout(sade, BEKLE), bitis = 0;
  function oynuyor() {
    if (basladi || gecti) return;
    basladi = true; clearTimeout(yedek);
    film.classList.add('is-acik');
    setTimeout(function () { kart.style.visibility = 'hidden'; }, 190);
    (function bak() { if (gecti) return; if (film.currentTime >= GEC_ANI || film.ended) return gec(1); requestAnimationFrame(bak); })();
    bitis = setTimeout(function () { gec(1); }, 9000);   // film takılırsa site kilitli kalmasın
  }
  /* Film ancak ilk karesindeyken görünür: o kare duran kartın aynısı. Sayfa kodunu okurken ana iş parçacığı donarsa film arkada
     ilerlemiş olur (ilk girişte 0,6-0,8 sn ölçüldü; iki kart üst üste görünüyordu) → başa sarılıp yeniden başlatılır. */
  var sarma = 0;
  film.addEventListener('playing', function () {
    if (basladi || gecti) return;
    if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(ilkKare); else setTimeout(ilkKare, 40);
  });
  function ilkKare() {
    if (basladi || gecti) return;
    if (film.currentTime <= .12 || sarma >= 2) return oynuyor();
    sarma++; film.pause(); film.currentTime = 0;
    film.addEventListener('seeked', function () { bosken(oynat); }, { once: true });
  }
  function oynat() { if (basladi || gecti) return; var p = film.play(); if (p && p.catch) p.catch(function () { /* izin yok (güç tasarrufu): yedek süresi sade hâli açar */ }); }
  function bosken(is) { if (window.requestIdleCallback) requestIdleCallback(is, { timeout: 700 }); else setTimeout(is, 120); }
  film.addEventListener('error', function () { clearTimeout(yedek); sade(); });
  oynat();                // hemen: sayfa kodu okunurken film ayrı iş parçacığında akar; geç görünürse ilkKare() başa sarar

  /* Kelimeleri filmdeki harflerin tam üstüne koyar (film object-fit: cover). */
  function yerlestir() {
    var W = innerWidth, H = innerHeight, o = Math.max(W / F.en, H / F.boy), sx = (W - F.en * o) / 2, sy = (H - F.boy * o) / 2;
    function nokta(n) { return [sx + n[0] * F.en * o, sy + n[1] * F.boy * o]; }
    F.kelime.forEach(function (k, i) {
      var e = kelimeler[i], a = nokta(k.sol), b = nokta(k.sag);
      e.style.fontSize = '100px'; var boy = 100 * (b[0] - a[0]) / e.getBoundingClientRect().width; e.style.fontSize = boy + 'px';
      var cizgi = document.createElement('i'); cizgi.style.cssText = 'display:inline-block;width:0;height:0'; e.appendChild(cizgi);
      var taban = cizgi.getBoundingClientRect().bottom - e.getBoundingClientRect().top; e.removeChild(cizgi);
      e._x = a[0]; e._y = a[1] - taban; e.style.transform = 'translate(' + e._x + 'px,' + e._y + 'px)';
    });
    return nokta(F.led);
  }

  /* Film gelmezse (yavaş ağ, güç tasarrufu): aynı krem, aynı kart, yazı sayfanın kendi yazısıyla yükselir. */
  function sade() {
    if (basladi || gecti) return;
    basladi = true;
    var bekle = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 400); })]) : Promise.resolve();
    bekle.then(function () {
      if (gecti) return;
      yerlestir();
      var hedef = ad === 'dik' ? 'translate(-50%, -96%) rotate(-3deg) scale(.86)' : 'translate(calc(-50% - 25vw), -50%) rotate(-3deg) scale(.9)';
      kart.animate([{ transform: 'translate(-50%, -50%) rotate(-8deg)' }, { transform: hedef }], { duration: 800, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' });
      kelimeler.forEach(function (e, i) {
        var y = 'translate(' + e._x + 'px,';
        e.animate([{ opacity: 0, transform: y + (e._y + 34) + 'px)' }, { opacity: 1, transform: y + e._y + 'px)' }], { duration: 620, delay: 480 + i * 110, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' });
      });
      bitis = setTimeout(function () { gec(1); }, 2900);
    });
  }

  /* Yazının ineceği yer: giriş kartı açıksa etiketi, değilse sayfanın başlığı. Kelime kelime ölçülür. */
  function inis() {
    var e = document.querySelector('.learner-gate-eyebrow') || (document.querySelector('.learner-gate') ? null : document.querySelector('.header-title'));
    if (!e || !e.getClientRects().length) return null;
    var m = Array.prototype.filter.call(e.childNodes, function (n) { return n.nodeType === 3 && /\S/.test(n.data); })[0];
    if (!m) return null;
    var yer = [], renk = getComputedStyle(e).color;
    F.kelime.forEach(function (k) {
      var i = m.data.toLocaleLowerCase('tr').indexOf(k.s.toLocaleLowerCase('tr')); if (i < 0) return;
      var r = document.createRange(); r.setStart(m, i); r.setEnd(m, i + k.s.length); yer.push(r.getBoundingClientRect());
    });
    return yer.length === kelimeler.length && yer[0].top < innerHeight ? { el: e, yer: yer, renk: renk } : null;
  }

  function atla(e) {
    if (e.type === 'keydown') { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); } }
    gec(.7);
  }
  document.addEventListener('pointerdown', atla, true);
  document.addEventListener('keydown', atla, true);

  function gec(hiz) {
    if (gecti) return;
    if (document.readyState === 'loading') {           // sayfa henüz okunuyor: inilecek yer yok, bitince geç
      document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { gec(hiz); }, 0); }, { once: true }); return;
    }
    gecti = true; clearTimeout(yedek); clearTimeout(bitis);
    document.removeEventListener('pointerdown', atla, true); document.removeEventListener('keydown', atla, true);
    var led = yerlestir(), sure = Math.round(1150 * hiz), koyu = kok.getAttribute('data-theme') === 'dark';
    var uzak = Math.max(led[0], innerWidth - led[0]), dik = Math.max(led[1], innerHeight - led[1]), cap = Math.sqrt(uzak * uzak + dik * dik) / 50 / .6;
    var ac = Math.round(sure * .48);                   // ışık bu sürede ekranı kaplar
    var goster = Math.round(sure * .66);               // sayfa, yazı üstüne varınca belirir (metnin üstünden geçmesin)
    isik.style.left = led[0] + 'px'; isik.style.top = led[1] + 'px';
    // Koyu temada zemin karanlık: LED'den karanlık yayılması ters durur; onun yerine odanın ışığı her yerde birden kısılır.
    if (koyu) isik.animate([{ opacity: 0, transform: 'scale(' + cap + ')' }, { opacity: 1, transform: 'scale(' + cap + ')' }], { duration: ac, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' });
    else isik.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(' + cap * .12 + ')', offset: .3 }, { opacity: 1, transform: 'scale(' + cap + ')' }],
      { duration: ac, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' });
    var hedef = inis();
    kelimeler.forEach(function (e, i) {
      var y0 = 'translate(' + e._x + 'px,' + e._y + 'px) scale(1)';
      e.getAnimations().forEach(function (a) { a.cancel(); });
      e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 110, fill: 'forwards' });
      if (!hedef) { e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ac * .6, delay: ac * .4, fill: 'forwards' }); return; }
      var r = hedef.yer[i], k = e.getBoundingClientRect(), o = r.width / k.width;
      // Dikeyde ortadan ortaya: iki yazının satır kutuları farklı boyda.
      var y1 = 'translate(' + r.left + 'px,' + (r.top + r.height / 2 - k.height * o / 2) + 'px) scale(' + o + ')';
      e.animate([{ transform: y0 }, { transform: y1 }], { duration: sure * .72, delay: sure * .14 + i * 40, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'both' });
      e.animate([{ color: RENK[i] }, { color: hedef.renk }], { duration: ac * .42, delay: ac * (koyu ? .5 : .34), fill: 'both' });
    });
    if (hedef) { hedef.el.style.transition = 'none'; hedef.eski = hedef.el.style.color; hedef.el.style.color = 'transparent'; }

    setTimeout(function () {                            // ekran ışıkla dolu: altındaki sayfa açılır
      film.pause(); film.remove(); kart.remove();
      sahne.classList.add('is-gecis');
      kok.classList.remove('gg-suruyor');
      isik.animate([{ opacity: 1 }, { opacity: 0 }], { duration: sure * .36, easing: 'ease-out', fill: 'forwards' });
      if (!document.querySelector('.learner-gate')) {
        Array.prototype.slice.call(document.querySelectorAll('.portal-main > *'), 0, 4).forEach(function (e, i) {
          e.animate([{ transform: 'translateY(22px)' }, { transform: 'none' }], { duration: 620, delay: i * 55, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
        });
      } else if (window.GirisSahne) window.GirisSahne.acilis(300);
    }, goster);
    setTimeout(function () {                            // yazı indi: yerini sayfanın kendi yazısı alır
      if (hedef) { hedef.el.style.color = hedef.eski; if (!hedef.el.style.color) hedef.el.style.removeProperty('color'); }
      kelimeler.forEach(function (e) { e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }); });
      setTimeout(function () { sahne.remove(); if (hedef) hedef.el.style.removeProperty('transition'); window.GirisGosterisi.bitti = true; document.dispatchEvent(new Event('giris-gosterisi-bitti')); }, 170);
    }, Math.round(sure * .86) + 60);
  }
  window.GirisGosterisi = { oynar: true, bitti: false, gec: gec };   // bitince 'giris-gosterisi-bitti' olayı: ağır işler (3B kart) onu bekler
})();
