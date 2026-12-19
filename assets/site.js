(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Year
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  // Nav
  var nav = $('#nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var mb = $('.menu-btn', nav);
    if (mb) {
      mb.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        mb.setAttribute('aria-expanded', String(open));
        mb.textContent = open ? 'Close' : 'Menu';
      });
      $$('.nav-links a, .nav-cta a', nav).forEach(function (a) {
        a.addEventListener('click', function () { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); mb.textContent = 'Menu'; });
      });
    }
  }

  // ── Tunnel ────────────────────────────────────────────
  var tunnel = $('#tunnel');
  if (tunnel) {
    var ITEMS = [
      {
        tag: 'Google review, 2 stars',
        raw: '"Waited 20 min Saturday and the dryer missed my whole roof." Mike R.',
        steps: [
          'Unhappy customer. Wait time and dryer issue. Reply today.',
          'Sorry about Saturday, Mike. That wait isn\'t our standard. I\'ve sent the dryer note to our site manager and added a free wash to your account.',
          'Approved by the Main St manager.',
          'Posted to Google. Logged to Main St.'
        ],
        done: 'Review reply posted on Google'
      },
      {
        tag: 'Instagram message',
        raw: '"Do you guys have a family plan?"',
        steps: [
          'Membership question. Sales opportunity.',
          'We do! Add up to 3 more cars to any membership at the family rate. Want the sign-up link?',
          'Auto-approved. Membership questions are set to send.',
          'Sent on Instagram with the sign-up link.'
        ],
        done: 'Membership question answered'
      },
      {
        tag: 'Saturday post',
        raw: 'Nothing scheduled for Saturday yet.',
        steps: [
          'Empty slot. Pollen season this week.',
          'Pollen\'s back. Unlimited members can come through as often as they want. See you Saturday ☀️🚗',
          'Approved by you.',
          'Scheduled for Facebook, Instagram and Google at 9am.'
        ],
        done: 'Saturday post scheduled'
      },
      {
        tag: 'Facebook comment',
        raw: '"Are you open on Christmas?"',
        steps: [
          'Hours question. Holiday schedule applies.',
          'We\'re closed Dec 25 so the team can be home with family. Back to regular hours on the 26th!',
          'Auto-approved. Hours questions are set to send.',
          'Replied on Facebook.'
        ],
        done: 'Holiday hours answered'
      }
    ];

    var queueEl = $('#queue'), doneEl = $('#done'), car = $('#car'), belt = $('#belt');
    var carTag = $('#car-tag'), carBody = $('#car-body'), carFoot = $('#car-foot');
    var stages = $$('.stage', tunnel);
    var runBtn = $('#run'), allBtn = $('#runall');
    var queue = ITEMS.slice(), busy = false;
    var FOOT = ['Reading', 'Drafting', 'Waiting for approval', 'Sending'];

    function renderQueue() {
      queueEl.innerHTML = '';
      queue.forEach(function (it) {
        var d = document.createElement('div');
        d.className = 'queue-item';
        d.innerHTML = '<b></b><span></span>';
        d.firstChild.textContent = it.tag;
        d.lastChild.textContent = it.raw;
        queueEl.appendChild(d);
      });
      var empty = queue.length === 0;
      runBtn.textContent = empty ? 'Start over' : 'Send the next one through';
      allBtn.hidden = empty;
    }

    function placeAt(el) {
      var t = tunnel.getBoundingClientRect(), r = el.getBoundingClientRect();
      var narrow = window.innerWidth <= 980;
      var x, y;
      if (narrow) { x = 0; y = r.top - t.top + 4; }
      else {
        x = r.left - t.left + (r.width - car.offsetWidth) / 2;
        y = r.top - t.top + 150;
      }
      car.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }

    function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }

    function runOne() {
      if (busy) return Promise.resolve();
      if (!queue.length) { queue = ITEMS.slice(); doneEl.innerHTML = ''; renderQueue(); return Promise.resolve(); }
      busy = true; runBtn.disabled = true; allBtn.disabled = true;
      var it = queue.shift(); renderQueue();
      carTag.textContent = it.tag; carBody.textContent = it.raw; carFoot.textContent = 'Entering';
      car.style.transition = 'none';
      placeAt(queueEl.parentNode);
      void car.offsetWidth;
      car.style.transition = '';
      car.classList.add('show');
      belt.classList.add('moving');

      var p = wait(250);
      stages.forEach(function (st, i) {
        p = p.then(function () {
          stages.forEach(function (s) { s.classList.remove('lit'); });
          st.classList.add('lit');
          placeAt(st);
          return wait(900);
        }).then(function () {
          carFoot.textContent = FOOT[i];
          if (i === 1) carBody.textContent = it.steps[1];
          else if (i === 0) carBody.textContent = it.steps[0];
          if (i === 2 || i === 3) carFoot.textContent = it.steps[i];
          return wait(i === 1 ? 1500 : 1000);
        });
      });
      return p.then(function () {
        placeAt(doneEl.parentNode);
        return wait(800);
      }).then(function () {
        stages.forEach(function (s) { s.classList.remove('lit'); });
        car.classList.remove('show');
        belt.classList.remove('moving');
        var d = document.createElement('div');
        d.className = 'done-item';
        d.innerHTML = '<b></b><span></span>';
        d.firstChild.textContent = it.done;
        d.lastChild.textContent = it.steps[3];
        doneEl.insertBefore(d, doneEl.firstChild);
        busy = false; runBtn.disabled = false; allBtn.disabled = false;
      });
    }

    runBtn.addEventListener('click', function () { runOne(); });
    allBtn.addEventListener('click', function () {
      var chain = Promise.resolve();
      var n = queue.length;
      for (var i = 0; i < n; i++) chain = chain.then(runOne);
    });
    renderQueue();

    // Send the first item through once when the tunnel comes into view.
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); setTimeout(runOne, 400); }
      }, { threshold: 0.5 });
      io.observe(tunnel);
    }
  }

  // ── Product tabs ──────────────────────────────────────
  var tabs = $$('[role="tab"]');
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (tab.id === 't-reports') drawBars();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (n) { e.preventDefault(); n.focus(); select(n); }
    });
  });

  // Reviews demo
  var approve = $('#rv-approve'), redo = $('#rv-redo'), draft = $('#rv-draft');
  var DRAFTS = [
    'Dana, that\'s on us and I\'m sorry. I\'ve refunded the duplicate charge and our manager will call you today to confirm. Thanks for your patience.',
    'Hi Dana, thanks for telling us. The double charge has been refunded and Andre, our Route 13 manager, will call you this afternoon.',
    'Dana, you shouldn\'t have had to chase us on this. The extra charge is refunded. Expect a call from our team today.'
  ];
  var di = 0;
  if (approve) {
    approve.addEventListener('click', function () {
      approve.textContent = 'Posted to Google'; approve.disabled = true; redo.disabled = true;
      var pill = approve.closest('.row').querySelector('.pill');
      pill.textContent = 'Replied'; pill.className = 'pill ok';
    });
    redo.addEventListener('click', function () { di = (di + 1) % DRAFTS.length; draft.textContent = DRAFTS[di]; });
  }

  // Posts demo
  var fill = $('#fill-week');
  if (fill) fill.addEventListener('click', function () {
    var fills = ['Tuesday tip: wash before the rain, not after.', 'Sunday drive? Start it clean.'];
    var k = 0;
    $$('#p-posts .day').forEach(function (d) {
      if (!d.querySelector('.post') && fills[k]) {
        var p = document.createElement('div'); p.className = 'post'; p.textContent = fills[k++]; d.appendChild(p);
      }
    });
    fill.textContent = 'Week is full'; fill.disabled = true;
  });

  // Chat demo
  var chat = $('#chat');
  $$('#chat-qs button').forEach(function (b) {
    b.addEventListener('click', function () {
      var q = document.createElement('div'); q.className = 'bubble them'; q.textContent = b.dataset.q; chat.appendChild(q);
      b.disabled = true;
      setTimeout(function () {
        var a = document.createElement('div'); a.className = 'bubble bot'; a.textContent = b.dataset.a; chat.appendChild(a);
      }, reduce ? 0 : 600);
    });
  });

  // Reports demo
  var DATA = [
    { v: [98, 71, 100, 94, 80, 96], note: 'Share of reviews answered within 24 hours, last 30 days.' },
    { v: [62, 48, 85, 70, 39, 77], note: 'Post reach by location, last 30 days.' },
    { v: [40, 88, 55, 61, 30, 47], note: 'Messages handled by location, last 30 days.' }
  ];
  var cur = 0;
  function drawBars() {
    var d = DATA[cur], max = Math.max.apply(null, d.v);
    $$('#bars div').forEach(function (b, i) {
      b.style.height = Math.round(d.v[i] / max * 100) + '%';
      b.className = d.v[i] === max ? 'hi' : '';
    });
    var n = $('#bars-note'); if (n) n.textContent = d.note + ' Sample data.';
  }
  $$('#metric button').forEach(function (b) {
    b.addEventListener('click', function () {
      cur = +b.dataset.m;
      $$('#metric button').forEach(function (x) { var on = x === b; x.className = on ? 'go' : ''; x.setAttribute('aria-pressed', String(on)); });
      drawBars();
    });
  });
})();
