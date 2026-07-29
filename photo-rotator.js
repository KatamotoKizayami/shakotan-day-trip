/*!
 * photo-rotator.js — <image-slot> の写真を一定間隔で入れ替える（単純スライドショー）
 *
 * ・HTML 側の src="" が各ギャラリーの1枚目。JSが動かなくても必ず1枚は表示される。
 * ・ユーザーが自分でドロップした写真（サイドカー .image-slots.state.json に
 *   保存されている）は image-slot 側で src より優先されるため、そのスロットは
 *   ローテーション対象から外す。
 * ・prefers-reduced-motion: reduce の環境では切り替えを行わない。
 * ・タブが非表示の間はタイマーを止める（通信とCPUの無駄を省く）。
 */
(function () {
  'use strict';

  var GALLERIES = {
    'hero-shakotan': [
      'img/web/blue/blue-01.webp', 'img/web/blue/blue-02.webp', 'img/web/blue/blue-03.webp',
      'img/web/blue/blue-04.webp', 'img/web/blue/blue-05.webp', 'img/web/blue/blue-06.webp'
    ],
    'shimamui': [
      'img/web/shimamui/shimamui-01.webp', 'img/web/shimamui/shimamui-02.webp',
      'img/web/shimamui/shimamui-03.webp', 'img/web/shimamui/shimamui-04.webp',
      'img/web/shimamui/shimamui-05.webp', 'img/web/shimamui/shimamui-06.webp'
    ],
    'bbq': [
      'img/web/camp/camp-01.webp', 'img/web/camp/camp-02.webp', 'img/web/camp/camp-03.webp',
      'img/web/camp/camp-04.webp', 'img/web/camp/camp-05.webp', 'img/web/camp/camp-06.webp'
    ]
  };

  var INTERVAL = 6000;   // 表示時間（ms）
  var FADE = 320;        // クロスフェード時間（ms）— CSSの transition と揃える
  var STAGGER = 2000;    // スロットごとの開始ずらし（ms）
  var STATE_FILE = '.image-slots.state.json';

  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function preload(url) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = im.onerror = function () { resolve(); };
      im.src = url;
    });
  }

  // ユーザーがドロップ済みのスロットIDを取得（無ければ空）
  function droppedIds() {
    return fetch(STATE_FILE, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) {
        var out = {};
        Object.keys(j || {}).forEach(function (k) {
          var v = j[k];
          var u = v && typeof v === 'object' ? v.u : v;
          if (typeof u === 'string' && /^data:image\//i.test(u)) out[k] = true;
        });
        return out;
      })
      .catch(function () { return {}; });
  }

  function startRotator(el, urls) {
    var i = 0, timer = 0, busy = false;

    function step() {
      if (busy || document.hidden) return;
      busy = true;
      var next = (i + 1) % urls.length;
      preload(urls[next]).then(function () {
        if (document.hidden) { busy = false; return; }   // 裏に回っている間は据え置き
        el.setAttribute('data-fading', '');              // フェードアウト
        setTimeout(function () {
          el.setAttribute('src', urls[next]);
          i = next;
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              el.removeAttribute('data-fading');          // フェードイン
              busy = false;
            });
          });
        }, FADE);
      });
    }

    function play() { if (!timer) timer = setInterval(step, INTERVAL); }
    function pause() { clearInterval(timer); timer = 0; }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else play();
    });
    play();
    return { pause: pause, play: play };
  }

  function boot() {
    if (reduced) return;   // 動きを減らす設定なら1枚目のまま
    droppedIds().then(function (dropped) {
      Object.keys(GALLERIES).forEach(function (id, n) {
        if (dropped[id]) return;                         // 自分で入れた写真を優先
        var el = document.getElementById(id);
        if (!el || GALLERIES[id].length < 2) return;
        setTimeout(function () { startRotator(el, GALLERIES[id]); }, n * STAGGER);
      });
    });
  }

  // defer 付きで読み込むため DOM は組み上がっているが、
  // カード内のスロットはインラインスクリプトが生成するので念のため両対応。
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
