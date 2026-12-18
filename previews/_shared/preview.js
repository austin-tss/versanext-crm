/* VersaNext client preview.
   A company page sets window.VNXT_PREVIEW, then loads this file.
   Required: name, slug, trade ("plumbing" | "hvac" | "mixed"),
     colors { primary, deep, accent, soft }, phone, city,
     services (string[]), logoText.
   Optional: serviceArea, phoneNote, website.
   To add a company, copy any /previews/<slug>/index.html, replace the
   config, and add a link on /previews/index.html.
   Records stay in localStorage under vnxt-preview:<slug>. Nothing is sent
   to a server. Prices are samples, not a company's rate card.
*/
(function () {
  "use strict";

  var cfg = window.VNXT_PREVIEW;
  if (!cfg || !cfg.slug || !cfg.colors) {
    document.body.innerHTML = "<p style='font-family:sans-serif;padding:24px'>This preview is missing its company config.</p>";
    return;
  }

  var STATUSES = ["Scheduled", "En Route", "On Site", "Done"];
  var KEY = "vnxt-preview:" + cfg.slug;
  var VERSION = 1;

  var PEOPLE = [
    ["Jordan Hale", "(850) 555-0148", "412 Example Oak Ln"],
    ["Priya Shah", "(850) 555-0162", "88 Sample Pine Ct"],
    ["Chris Nguyen", "(850) 555-0177", "1507 Preview Magnolia Dr"],
    ["Elena Brooks", "(850) 555-0194", "73 Demo Circle"],
    ["Marcus Webb", "(850) 555-0118", "220 Fictional Lake Rd"],
    ["Dana Okonkwo", "(850) 555-0133", "19 Practice Way"],
    ["Luis Ortega", "(850) 555-0186", "640 Mockingbird Ter"],
    ["Hannah Cole", "(850) 555-0125", "5 North Example St"],
    ["Andre Mitchell", "(850) 555-0190", "818 Sample Creek Dr"],
    ["Sofia Alvarez", "(850) 555-0104", "27 Preview Park Ave"]
  ];

  var TECHS = [
    "Avery Cole", "Sam Ortiz", "Riley Chen", "Jordan Blake", "Casey Nguyen",
    "Drew Patel", "Quinn Brooks", "Morgan Ellis", "Alex Rivera", "Taylor Brooks"
  ];

  var PRICE = {
    plumbing: [
      ["Service call", 89],
      ["Leak repair", 275],
      ["Drain clearing", 189],
      ["Water heater repair", 320],
      ["Water heater installation", 1850],
      ["Toilet repair", 145],
      ["Faucet repair", 165],
      ["Sewer line service", 420],
      ["Repipe section", 640],
      ["Gas line service", 380],
      ["Backflow test", 125],
      ["Fixture installation", 240],
      ["Annual plumbing check-up", 179]
    ],
    hvac: [
      ["Service call", 89],
      ["AC not cooling — repair", 289],
      ["Heat not working — repair", 289],
      ["System tune-up", 129],
      ["Maintenance plan visit", 189],
      ["System installation", 6400],
      ["Thermostat replacement", 240],
      ["Duct cleaning", 399],
      ["Indoor air quality add-on", 450],
      ["Mini-split install", 3200],
      ["Capacitor replacement", 210]
    ]
  };

  var ISSUES = {
    plumbing: ["Water heater leaking", "Kitchen sink leak", "Drain clog", "Running toilet", "No hot water", "Sewer line backup", "Faucet drip", "Slab leak check"],
    hvac: ["AC not cooling", "Heat not working", "System tune-up", "System install", "Maintenance plan visit", "Thermostat blank", "Weak airflow", "Mini-split service"]
  };

  var HISTORY = {
    plumbing: [
      ["Last fall", "Replaced a kitchen faucet cartridge."],
      ["Earlier this year", "Cleared a slow hall-bath drain."],
      ["Last winter", "Flushed a tank water heater."],
      ["Last summer", "Reset a running toilet."]
    ],
    hvac: [
      ["Last spring", "Completed a cooling tune-up."],
      ["Last summer", "Replaced a run capacitor on a sample visit."],
      ["Last fall", "Checked the heat pump before cold weather."],
      ["Earlier this year", "Changed filters and washed the outdoor coil."]
    ]
  };

  var PAID = {
    plumbing: ["Water heater installation", "Water heater installation", "Sewer line service", "Repipe section", "Leak repair", "Drain clearing", "Annual plumbing check-up", "Gas line service"],
    hvac: ["System installation", "Mini-split install", "AC not cooling — repair", "Heat not working — repair", "Duct cleaning", "Thermostat replacement", "Capacitor replacement", "System tune-up", "Maintenance plan visit"],
    mixed: ["System installation", "Water heater installation", "AC not cooling — repair", "Leak repair", "System tune-up", "Drain clearing", "Maintenance plan visit"]
  };

  var UNPAID = {
    plumbing: [["Toilet repair"], ["Faucet repair"]],
    hvac: [["Capacitor replacement"], ["Indoor air quality add-on"]],
    mixed: [["Leak repair"], ["Heat not working — repair"]]
  };

  var OPEN_EST = {
    plumbing: [["Water heater installation", "Service call"], ["Drain clearing"]],
    hvac: [["System installation", "Thermostat replacement"], ["System tune-up"]],
    mixed: [["Water heater installation", "Service call"], ["System tune-up", "AC not cooling — repair"]]
  };

  var NAV = [
    ["dashboard", "Home", "Dashboard"],
    ["jobs", "Jobs", "Jobs"],
    ["customers", "Customers", "Customers"],
    ["billing", "Billing", "Billing"],
    ["ai", "AI", "AI Receptionist"]
  ];

  var ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"/></svg>',
    jobs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Z"/></svg>',
    customers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7 9v-1.2C5 16.2 8.1 14 12 14s7 2.2 7 5.8V21Z"/></svg>',
    billing: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm8 1.5V8h4.5ZM8 12h8v2H8Zm0 4h6v2H8Z"/></svg>',
    ai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></svg>'
  };

  var route = "dashboard";
  var jobsMode = "list";
  var moneyMode = "estimates";
  var query = "";
  var sheet = null;
  var draft = null;
  var aiShown = 0;
  var aiTimer = 0;
  var toastTimer = 0;

  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function money(amount) {
    return Number(amount || 0).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }

  function total(items) {
    return (items || []).reduce(function (sum, line) { return sum + line.price * line.qty; }, 0);
  }

  function tradeKey() {
    return cfg.trade === "hvac" || cfg.trade === "mixed" ? cfg.trade : "plumbing";
  }

  function catalog() {
    var plumbing = PRICE.plumbing.map(pair);
    var hvac = PRICE.hvac.map(pair);
    if (cfg.trade === "hvac") return hvac;
    if (cfg.trade === "mixed") return plumbing.concat(hvac.filter(function (row) { return row.name !== "Service call"; }));
    return plumbing;
  }

  function pair(entry) {
    return { name: entry[0], price: entry[1] };
  }

  function issues() {
    if (cfg.trade === "mixed") {
      var out = [];
      var n = Math.max(ISSUES.plumbing.length, ISSUES.hvac.length);
      for (var i = 0; i < n; i++) {
        if (ISSUES.plumbing[i]) out.push(ISSUES.plumbing[i]);
        if (ISSUES.hvac[i]) out.push(ISSUES.hvac[i]);
      }
      return out;
    }
    if (cfg.trade === "hvac") return ISSUES.hvac.slice();
    return ISSUES.plumbing.slice();
  }

  function findPrice(name) {
    var rows = catalog();
    for (var i = 0; i < rows.length; i++) if (rows[i].name === name) return rows[i];
    return null;
  }

  function line(name) {
    var src = findPrice(name);
    if (!src) return null;
    return { name: src.name, price: src.price, qty: 1 };
  }

  function lines(names) {
    return names.map(line).filter(Boolean);
  }

  function customer(id) {
    return state.customers.find(function (row) { return row.id === id; }) || null;
  }

  function dayName(offset) {
    var n = Number(offset);
    if (n === 0) return "Today";
    if (n === 1) return "Tomorrow";
    if (n === -1) return "Yesterday";
    var base = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
    base.setDate(base.getDate() + n);
    return base.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  function formatTime(value) {
    var parts = String(value || "09:00").split(":");
    var h = Number(parts[0]);
    var m = parts[1] || "00";
    var suffix = h >= 12 ? "PM" : "AM";
    var hour = h % 12 || 12;
    return hour + ":" + m + " " + suffix;
  }

  function statusClass(status) {
    if (status === "En Route") return "enroute";
    if (status === "On Site") return "onsite";
    if (status === "Done") return "done";
    if (status === "open" || status === "unpaid") return status;
    if (status === "invoiced" || status === "paid") return status;
    return "scheduled";
  }

  function floridaDate() {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "long",
      month: "long",
      day: "numeric"
    }).format(new Date());
  }

  function monthName() {
    return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long" }).format(new Date());
  }

  function telHref(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 10) digits = "1" + digits;
    return "tel:+" + digits;
  }

  function pageCopy() {
    if (route === "dashboard") return ["Dashboard", floridaDate()];
    if (route === "jobs") return ["Jobs", "Tap a status to move a job forward."];
    if (route === "customers") return ["Customers", "Sample households. History on this page is example data."];
    if (route === "billing") return ["Estimates & invoices", "Sample prices. Nothing here is billed or collected."];
    return ["AI Receptionist", "Scripted demo. Not a live assistant, and not a real customer."];
  }

  function kpis() {
    var jobs = state.jobs.filter(function (job) { return job.dayOffset === 0; }).length;
    var estimates = state.estimates.filter(function (row) { return row.status === "open"; }).length;
    var unpaid = state.invoices.filter(function (row) { return row.status === "unpaid"; }).length;
    var revenue = state.invoices.filter(function (row) { return row.status === "paid"; }).reduce(function (sum, row) {
      return sum + total(row.items);
    }, 0);
    return { jobs: jobs, estimates: estimates, unpaid: unpaid, revenue: revenue };
  }

  function seed() {
    var start = hash(cfg.slug);
    var people = [];
    var i;
    for (i = 0; i < 8; i++) {
      var src = PEOPLE[(start + i) % PEOPLE.length];
      var histPool = cfg.trade === "hvac" ? HISTORY.hvac : cfg.trade === "mixed" ? HISTORY.plumbing.concat(HISTORY.hvac) : HISTORY.plumbing;
      people.push({
        id: "c" + (i + 1),
        name: src[0],
        phone: src[1],
        address: src[2] + ", " + cfg.city,
        notes: "",
        history: [
          { when: histPool[i % histPool.length][0], summary: histPool[i % histPool.length][1] },
          { when: histPool[(i + 3) % histPool.length][0], summary: histPool[(i + 3) % histPool.length][1] }
        ]
      });
    }
    var techs = [0, 1, 2].map(function (n) { return TECHS[(start + n) % TECHS.length]; });
    var issueList = issues();
    var pattern = [
      [0, "08:00", "En Route", 0, 0, 0],
      [0, "10:30", "Scheduled", 1, 1, 1],
      [0, "13:00", "On Site", 2, 2, 0],
      [0, "15:30", "Scheduled", 3, 3, 2],
      [1, "09:00", "Scheduled", 4, 4, 1],
      [-1, "11:00", "Done", 5, 5, 2]
    ];
    var jobs = pattern.map(function (row, index) {
      return {
        id: "j" + (index + 1),
        customerId: people[row[4]].id,
        tech: techs[row[5]],
        dayOffset: row[0],
        time: row[1],
        issue: issueList[row[3] % issueList.length],
        status: row[2],
        notes: ""
      };
    });
    var kind = tradeKey();
    var estimates = OPEN_EST[kind].map(function (names, index) {
      return {
        id: "e" + (index + 1),
        number: "EST-" + (4401 + index),
        customerId: people[index === 0 ? 4 : 6].id,
        status: "open",
        items: lines(names),
        note: ""
      };
    });
    var invoices = [];
    UNPAID[kind].forEach(function (names, index) {
      invoices.push({
        id: "i" + (index + 1),
        number: "INV-" + (5501 + index),
        customerId: people[index === 0 ? 7 : 1].id,
        estimateId: null,
        status: "unpaid",
        items: lines(names),
        note: ""
      });
    });
    PAID[kind].forEach(function (name, index) {
      invoices.push({
        id: "i" + (index + 3),
        number: "INV-" + (5510 + index),
        customerId: people[index % people.length].id,
        estimateId: null,
        status: "paid",
        items: lines([name]),
        note: ""
      });
    });
    return { customers: people, techs: techs, jobs: jobs, estimates: estimates, invoices: invoices, seq: 80 };
  }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && raw.v === VERSION && raw.state && raw.state.customers && raw.state.jobs) return raw.state;
    } catch (err) { /* keep the sample data in memory */ }
    return null;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, state: state })); } catch (err) { /* private mode */ }
  }

  var state = load();
  if (!state) {
    state = seed();
    save();
  }

  function nextId(prefix) {
    state.seq += 1;
    return prefix + state.seq;
  }

  function toast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("on"); }, 2400);
  }

  function applyColors() {
    var root = document.documentElement;
    root.style.setProperty("--primary", cfg.colors.primary);
    root.style.setProperty("--deep", cfg.colors.deep);
    root.style.setProperty("--accent", cfg.colors.accent);
    root.style.setProperty("--soft", cfg.colors.soft);
    document.title = cfg.name + " · Preview";
    var theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", cfg.colors.deep);
  }

  function mark(text) {
    var size = String(text || "").length >= 8 ? 10 : 12;
    return '<div class="mark" style="font-size:' + size + 'px">' + esc(text) + "</div>";
  }

  function navButtons(long) {
    return NAV.map(function (item) {
      var label = long ? item[2] : '<span class="short">' + item[1] + '</span><span class="long">' + item[2] + "</span>";
      return '<button type="button" data-act="nav" data-nav="' + item[0] + '">' + ICONS[item[0]] + label + "</button>";
    }).join("");
  }

  function shell() {
    var phone = '<a href="' + telHref(cfg.phone) + '">' + esc(cfg.phone) + "</a>";
    var note = cfg.phoneNote ? "<br>" + esc(cfg.phoneNote) : "";
    document.body.innerHTML =
      '<div class="shell">' +
        '<aside class="rail">' +
          '<div class="rail-brand">' + mark(cfg.logoText) +
            '<div><p class="co-name">' + esc(cfg.name) + '</p><p class="sub">' + esc(cfg.city) + "</p></div>" +
          "</div>" +
          '<nav aria-label="Preview">' + navButtons(true) + "</nav>" +
          '<div class="rail-foot"><b>VNXT</b><br>Built by VersaNext<br>A division of Tech Sourced Solutions</div>' +
        "</aside>" +
        '<div class="maincol">' +
          '<header class="topbar">' +
            '<div class="brandrow">' + mark(cfg.logoText) +
              '<div class="brand-copy"><h1 class="co-name">' + esc(cfg.name) + '</h1><p class="sub">' + esc(cfg.city) + " · " + phone + note + "</p></div>" +
              '<button type="button" class="reset" data-act="reset">Reset demo</button>' +
            "</div>" +
            '<div class="pagerow"><div><h2 id="page-title"></h2><p id="page-sub"></p></div>' +
              '<button type="button" class="reset" data-act="reset">Reset demo</button></div>' +
          "</header>" +
          '<div class="stage"><div id="view"></div>' +
            '<footer class="footer"><div class="vnxt">VNXT</div>Built by <strong>VersaNext</strong> · A division of Tech Sourced Solutions' +
            "<p>Preview only. No login, no payment, and nothing leaves this browser.</p></footer>" +
          "</div>" +
          '<nav class="tabs" aria-label="Preview">' + navButtons(false) + "</nav>" +
        "</div>" +
      "</div>" +
      '<div id="toast" class="toast" role="status"></div><div id="sheet"></div>';
  }

  function jobCard(job, compact) {
    var person = customer(job.customerId);
    var name = person ? person.name : "Unknown customer";
    var address = person ? person.address : "";
    return '<article class="job ' + statusClass(job.status) + '" data-issue="' + esc(job.issue) + '">' +
      '<div class="job-top"><span class="when">' + esc(dayName(job.dayOffset)) + " · " + esc(formatTime(job.time)) + "</span>" +
      '<button type="button" class="chip ' + statusClass(job.status) + '" data-act="status" data-id="' + esc(job.id) + '" aria-label="Status ' + esc(job.status) + '. Tap to update.">' + esc(job.status) + "</button></div>" +
      "<h3>" + esc(name) + "</h3>" +
      '<p class="issue">' + esc(job.issue) + "</p>" +
      (compact ? "" : '<p class="meta">' + esc(address) + " · " + esc(job.tech) + "</p>") +
      (compact ? '<p class="meta">' + esc(job.tech) + "</p>" : "") +
      '<button type="button" class="textbtn" data-act="edit-job" data-id="' + esc(job.id) + '">Edit</button></article>';
  }

  function dashboardHtml() {
    var stats = kpis();
    var today = state.jobs.filter(function (job) { return job.dayOffset === 0; });
    var cards = today.slice(0, 3).map(function (job) { return jobCard(job, false); }).join("");
    var more = today.length > 3 ? '<button type="button" class="textbtn" data-act="nav" data-nav="jobs">See all ' + today.length + " jobs</button>" : "";
    return '<div class="banner">Example data. Customers, jobs, and dollar amounts are fictional.</div>' +
      '<section class="kpis">' +
        kpi("jobs", stats.jobs, "Today's jobs", "On the board", "jobs") +
        kpi("estimates", stats.estimates, "Open estimates", "Not invoiced", "billing") +
        kpi("unpaid", stats.unpaid, "Unpaid invoices", "Sample balances", "billing") +
        kpi("revenue", money(stats.revenue), "Revenue this month", monthName() + " · sample", "billing") +
      "</section>" +
      '<div class="dash-grid"><section><div class="section-label"><h3>Today\'s jobs</h3>' +
        '<button type="button" data-act="nav" data-nav="jobs">Dispatch</button></div>' +
        (cards || '<p class="empty">No jobs on today\'s sample board.</p>') + more +
      "</section><div class=\"side-col\">" + missedCall() + aiTeaser() + "</div></div>" +
      servicesBlock();
  }

  function kpi(key, value, label, note, dest) {
    return '<button type="button" class="kpi" data-act="nav" data-nav="' + dest + '"><b data-kpi="' + key + '">' + value + "</b><span>" + label + "</span><small>" + note + "</small></button>";
  }

  function missedCopy() {
    var phone = cfg.phone;
    if (cfg.trade === "hvac") return "Sorry we missed your call. Reply NO COOL, NO HEAT, or TUNE-UP and this example text-back would offer a window, or call " + phone + ".";
    if (cfg.trade === "mixed") return "Sorry we missed your call. Reply LEAK, NO COOL, or NO HEAT and this example text-back would offer a window, or call " + phone + ".";
    return "Sorry we missed your call. Reply LEAK, CLOG, or WATER HEATER and this example text-back would offer a window, or call " + phone + ".";
  }

  function missedCall() {
    return '<article class="callcard"><span class="pill">Example</span><h3>Missed-call text-back</h3>' +
      '<p class="meta">Today · 6:12 PM · unanswered call</p><div class="sms"><b>' + esc(cfg.name) + "</b><p>" + esc(missedCopy()) + "</p></div></article>";
  }

  function aiTeaser() {
    var line = cfg.trade === "hvac" ? "An after-hours text about AC that is not cooling." : cfg.trade === "mixed" ? "An after-hours text about heat and a drip." : "An after-hours text about a kitchen leak.";
    return '<button type="button" class="teaser" data-act="nav" data-nav="ai"><span class="pill">Scripted demo</span><strong>AI Receptionist</strong><span class="meta">' + line + "</span></button>";
  }

  function servicesBlock() {
    var chips = (cfg.services || []).map(function (name) { return '<span class="svc">' + esc(name) + "</span>"; }).join("");
    var site = cfg.website ? '<p class="hint"><a href="' + esc(cfg.website) + '" rel="noopener noreferrer">Company site</a></p>' : "";
    return '<section class="services card"><h3>Services</h3><p class="hint">' + esc(cfg.serviceArea || cfg.city) + ". Taken from their public site. Prices in this preview are samples, not a rate card.</p>" + site + '<div class="chips">' + chips + "</div></section>";
  }

  function jobsHtml() {
    var listBtn = jobsMode === "list" ? " on" : "";
    var boardBtn = jobsMode === "board" ? " on" : "";
    var body = jobsMode === "board" ? boardHtml() : listHtml();
    return '<div class="page-head view-title"><h2>Jobs</h2><p>Tap a status to move a job forward.</p></div>' +
      '<div class="toolbar"><div class="seg" role="tablist" aria-label="Jobs layout" style="margin:0;flex:1"><button type="button" class="' + listBtn + '" data-act="jobs-mode" data-mode="list">List</button><button type="button" class="' + boardBtn + '" data-act="jobs-mode" data-mode="board">Board</button></div>' +
      '<button type="button" class="btn" data-act="new-job">Add job</button></div>' + body;
  }

  function listHtml() {
    var groups = [];
    state.jobs.forEach(function (job) {
      var key = String(job.dayOffset);
      if (!groups.some(function (group) { return group.key === key; })) groups.push({ key: key, offset: job.dayOffset, jobs: [] });
    });
    groups.forEach(function (group) {
      group.jobs = state.jobs.filter(function (job) { return String(job.dayOffset) === group.key; })
        .slice().sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    });
    groups.sort(function (a, b) {
      var rank = function (n) { return n === 0 ? 0 : n > 0 ? 1 : 2; };
      return rank(a.offset) - rank(b.offset) || a.offset - b.offset;
    });
    if (!groups.length) return '<p class="empty">No jobs yet.</p>';
    return groups.map(function (group) {
      return '<div class="section-label"><h3>' + esc(dayName(group.offset)) + "</h3></div>" + group.jobs.map(function (job) { return jobCard(job, false); }).join("");
    }).join("");
  }

  function boardHtml() {
    var cols = state.techs.map(function (tech) {
      var jobs = state.jobs.filter(function (job) { return job.tech === tech && job.dayOffset === 0; })
        .slice().sort(function (a, b) { return a.time < b.time ? -1 : 1; });
      var cards = jobs.map(function (job) { return jobCard(job, true); }).join("") || '<p class="empty">Nothing on today\'s board.</p>';
      return '<section class="col"><h3>' + esc(tech) + "<span>" + jobs.length + "</span></h3>" + cards + "</section>";
    }).join("");
    return '<p class="hint">Board is today, by sample technician. The list also has tomorrow and yesterday.</p><div class="board">' + cols + "</div>";
  }

  function customersHtml() {
    var rows = state.customers.map(function (person) {
      var hay = (person.name + " " + person.address + " " + person.phone).toLowerCase();
      return '<button type="button" class="person" data-act="open-customer" data-id="' + esc(person.id) + '" data-search="' + esc(hay) + '"><div class="row-top"><h3>' + esc(person.name) + '</h3><span class="meta">' + esc(person.phone) + '</span></div><small>' + esc(person.address) + "</small><small>" + esc(lastService(person)) + "</small></button>";
    }).join("");
    return '<div class="page-head view-title"><h2>Customers</h2><p>Sample households. History on this page is example data.</p></div>' +
      '<div class="toolbar"><button type="button" class="btn" data-act="new-customer">Add customer</button></div>' +
      '<input id="q" class="search" type="search" placeholder="Search sample customers" autocomplete="off" aria-label="Search sample customers">' +
      '<div id="people">' + rows + "</div>";
  }

  function lastService(person) {
    var done = state.jobs.filter(function (job) { return job.customerId === person.id && job.status === "Done"; });
    if (done.length) return "Latest on the board: " + done[0].issue;
    if (person.history && person.history.length) return person.history[0].summary;
    return "No sample history yet";
  }

  function billingHtml() {
    var estOn = moneyMode === "estimates" ? " on" : "";
    var invOn = moneyMode === "invoices" ? " on" : "";
    var rows = moneyMode === "estimates" ? state.estimates : state.invoices;
    var body = rows.length ? rows.map(docRow).join("") : '<p class="empty">Nothing in this list yet.</p>';
    return '<div class="page-head view-title"><h2>Estimates & invoices</h2><p>Sample prices. Nothing here is billed or collected.</p></div>' +
      '<div class="seg" role="tablist"><button type="button" class="' + estOn + '" data-act="money-mode" data-mode="estimates">Estimates</button><button type="button" class="' + invOn + '" data-act="money-mode" data-mode="invoices">Invoices</button></div>' +
      '<div class="toolbar"><button type="button" class="btn" data-act="new-estimate">New estimate</button></div>' + body;
  }

  function docRow(row) {
    var person = customer(row.customerId);
    var kind = row.number.indexOf("EST") === 0 ? "estimate" : "invoice";
    return '<button type="button" class="doc" data-act="open-' + kind + '" data-id="' + esc(row.id) + '"><div class="doc-top"><strong>' + esc(row.number) + '</strong><span class="chip static ' + statusClass(row.status) + '">' + esc(labelStatus(row.status)) + '</span></div><h3>' + esc(person ? person.name : "Customer") + '</h3><small>' + money(total(row.items)) + " · " + row.items.length + " line" + (row.items.length === 1 ? "" : "s") + "</small></button>";
  }

  function labelStatus(status) {
    if (status === "open") return "Open";
    if (status === "invoiced") return "Invoiced";
    if (status === "unpaid") return "Unpaid";
    if (status === "paid") return "Paid";
    return status;
  }

  function aiHtml() {
    return '<div class="page-head view-title"><h2>AI Receptionist</h2><p>Scripted demo. Not a live assistant, and not a real customer.</p></div>' +
      '<div class="banner">Plays by itself. Replay restarts the same script. No message is sent.</div>' +
      '<div class="phone"><div class="phone-top"><span>Text · ' + esc(cfg.name) + '</span><span class="pill">Demo</span></div><div class="log" id="chat-log"></div></div>' +
      '<button type="button" class="btn replay" data-act="replay-ai">Replay demo</button>';
  }

  function viewHtml() {
    if (route === "jobs") return jobsHtml();
    if (route === "customers") return customersHtml();
    if (route === "billing") return billingHtml();
    if (route === "ai") return aiHtml();
    return '<div class="page-head view-title"><h2>Dashboard</h2><p>' + esc(floridaDate()) + "</p></div>" + dashboardHtml();
  }

  function aiScript() {
    var name = cfg.name;
    var phone = cfg.phone;
    if (cfg.trade === "hvac") {
      return [
        ["them", "Customer", "The AC is running, but the air from the vents is warm."],
        ["ai", "AI receptionist", "I'm the after-hours assistant for " + name + ". Is the thermostat set to cool, and is the outdoor unit making any sound?"],
        ["them", "Customer", "It is set to cool. The outdoor unit is humming, and the house is warm. I'm at 1507 Preview Magnolia Drive."],
        ["ai", "AI receptionist", "That needs a technician, not just a filter check. I can book tomorrow, 8:00 to 10:00 AM, for AC not cooling."],
        ["them", "Customer", "Please do. Morning works."],
        ["ai", "AI receptionist", "You're booked for tomorrow, 8:00 to 10:00 AM, AC not cooling. A technician will text when they are on the way. Call " + phone + " if someone in the house is sensitive to the heat. This thread is a scripted example."]
      ];
    }
    if (cfg.trade === "mixed") {
      return [
        ["them", "Customer", "The heat pump is blowing cold air, and there is a drip under the air handler."],
        ["ai", "AI receptionist", "I'm the after-hours assistant for " + name + ". I can book someone who handles the heat and the drain. Is the drip staying in the pan?"],
        ["them", "Customer", "It is in the pan for now. The house is getting cold. I'm at 88 Sample Pine Court."],
        ["ai", "AI receptionist", "I can put you on tomorrow, 8:00 to 10:00 AM, for no heat and the air-handler drip. Does that window work?"],
        ["them", "Customer", "Yes, that works."],
        ["ai", "AI receptionist", "You're booked for tomorrow, 8:00 to 10:00 AM. A technician will text when they are on the way. If water starts overflowing, call " + phone + ". This thread is a scripted example."]
      ];
    }
    return [
      ["them", "Customer", "It's after 9 and water is coming out from under the kitchen sink."],
      ["ai", "AI receptionist", "I'm the after-hours assistant for " + name + ". Sorry about the leak. If you can, shut the valve under the sink. Is water reaching a ceiling below?"],
      ["them", "Customer", "The valve is off and it is slowing down. No ceiling leak. I'm at 412 Example Oak Lane."],
      ["ai", "AI receptionist", "Thank you. I can put a plumber on tomorrow, 8:00 to 10:00 AM, for a kitchen-sink leak. Does that window work?"],
      ["them", "Customer", "Yes. 8 to 10 is good."],
      ["ai", "AI receptionist", "You're booked for tomorrow, 8:00 to 10:00 AM. A technician will text when they are on the way. If the water starts again, call " + phone + ". This thread is a scripted example."]
    ];
  }

  function paintAi() {
    var log = document.getElementById("chat-log");
    if (!log) return;
    var script = aiScript();
    var html = script.slice(0, aiShown).map(function (msg) {
      return '<div class="msg ' + msg[0] + '"><small>' + esc(msg[1]) + "</small><p>" + esc(msg[2]) + "</p></div>";
    }).join("");
    if (aiShown < script.length) html += '<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>';
    log.innerHTML = html;
    var phone = log.closest(".phone");
    if (phone) phone.scrollTop = phone.scrollHeight;
  }

  function startAi(force) {
    var script = aiScript();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    clearInterval(aiTimer);
    if (!force && aiShown > 0 && !reduce) {
      paintAi();
      return;
    }
    if (reduce) {
      aiShown = script.length;
      paintAi();
      return;
    }
    aiShown = 1;
    paintAi();
    aiTimer = setInterval(function () {
      aiShown += 1;
      paintAi();
      if (aiShown >= script.length) clearInterval(aiTimer);
    }, 1100);
  }

  function options(list, current, labeler) {
    var values = list.slice();
    if (current != null && values.every(function (value) { return String(value) !== String(current); })) values.unshift(current);
    return values.map(function (value) {
      var selected = String(value) === String(current) ? " selected" : "";
      var label = labeler ? labeler(value) : value;
      return '<option value="' + esc(value) + '"' + selected + ">" + esc(label) + "</option>";
    }).join("");
  }

  function field(name, label, control) {
    return '<div class="field"><label for="' + name + '">' + label + "</label>" + control + "</div>";
  }

  function sheetWrap(title, body) {
    return '<div class="backdrop"><button type="button" class="backdrop-hit" data-act="close" aria-label="Close"></button><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="handle"></div><div class="sheet-top"><h3>' + esc(title) + '</h3><button type="button" class="textbtn" data-act="close">Close</button></div>' + body + "</div></div>";
  }

  function jobForm() {
    var times = [];
    for (var h = 7; h <= 18; h++) {
      times.push(String(h).padStart(2, "0") + ":00");
      if (h !== 18) times.push(String(h).padStart(2, "0") + ":30");
    }
    var days = [-1, 0, 1, 2];
    return '<form data-form="job" autocomplete="off">' +
      field("customerId", "Customer", '<select id="customerId" data-field="customerId">' + state.customers.map(function (person) {
        return '<option value="' + esc(person.id) + '"' + (person.id === draft.customerId ? " selected" : "") + ">" + esc(person.name) + "</option>";
      }).join("") + "</select>") +
      field("issue", "Issue", '<input id="issue" data-field="issue" list="issue-list" value="' + esc(draft.issue) + '" required><datalist id="issue-list">' + issues().map(function (issue) { return "<option>" + esc(issue) + "</option>"; }).join("") + "</datalist>") +
      field("tech", "Technician", '<select id="tech" data-field="tech">' + options(state.techs, draft.tech) + "</select>") +
      field("dayOffset", "Day", '<select id="dayOffset" data-field="dayOffset">' + options(days, draft.dayOffset, dayName) + "</select>") +
      field("time", "Time", '<select id="time" data-field="time">' + options(times, draft.time, formatTime) + "</select>") +
      field("status", "Status", '<select id="status" data-field="status">' + options(STATUSES, draft.status) + "</select>") +
      field("notes", "Notes", '<textarea id="notes" data-field="notes">' + esc(draft.notes || "") + "</textarea>") +
      '<p class="hint">Sample technician names are fictional.</p>' +
      '<div class="actions"><button type="submit" class="btn">Save job</button>' +
      (draft.id ? '<button type="button" class="btn-line" data-act="delete-job">Delete</button>' : "") +
      '<button type="button" class="btn-ghost" data-act="close">Cancel</button></div></form>';
  }

  function customerForm() {
    return '<form data-form="customer" autocomplete="off">' +
      field("name", "Name", '<input id="name" data-field="name" value="' + esc(draft.name) + '" required autocomplete="off">') +
      field("phone", "Phone", '<input id="phone" data-field="phone" value="' + esc(draft.phone) + '" autocomplete="off" inputmode="tel">') +
      field("address", "Address", '<input id="address" data-field="address" value="' + esc(draft.address) + '" autocomplete="off" required>') +
      field("notes", "Notes", '<textarea id="notes" data-field="notes">' + esc(draft.notes || "") + "</textarea>") +
      '<p class="hint">Use example details. They stay in this browser only.</p>' +
      '<div class="actions"><button type="submit" class="btn">Save customer</button>' +
      (draft.id ? '<button type="button" class="btn-line" data-act="delete-customer">Delete</button>' : "") +
      '<button type="button" class="btn-ghost" data-act="close">Cancel</button></div></form>';
  }

  function customerDetail(person) {
    var hist = (person.history || []).map(function (item) {
      return "<li><small>" + esc(item.when) + "</small><div>" + esc(item.summary) + "</div></li>";
    }).join("");
    var jobs = state.jobs.filter(function (job) { return job.customerId === person.id; }).map(function (job) {
      return "<li><small>" + esc(dayName(job.dayOffset)) + " · " + esc(job.status) + "</small><div>" + esc(job.issue) + "</div></li>";
    }).join("");
    return '<p class="meta">' + esc(person.phone) + "</p><p>" + esc(person.address) + "</p>" +
      (person.notes ? "<p>" + esc(person.notes) + "</p>" : "") +
      '<h3 style="margin-top:14px;font-size:16px">On the board</h3><ul class="history">' + (jobs || "<li>No jobs yet.</li>") + "</ul>" +
      '<h3 style="margin-top:14px;font-size:16px">Earlier sample visits</h3><ul class="history">' + (hist || "<li>No earlier visits.</li>") + "</ul>" +
      '<div class="actions"><button type="button" class="btn" data-act="edit-customer" data-id="' + esc(person.id) + '">Edit</button>' +
      '<button type="button" class="btn-ghost" data-act="job-for" data-id="' + esc(person.id) + '">Add job</button>' +
      '<button type="button" class="btn-ghost" data-act="estimate-for" data-id="' + esc(person.id) + '">Estimate</button></div>';
  }

  function estimateForm() {
    var catalogButtons = catalog().map(function (row, index) {
      return '<button type="button" data-act="add-line" data-index="' + index + '">' + esc(row.name) + " · " + money(row.price) + "</button>";
    }).join("");
    var lineRows = draft.items.length ? draft.items.map(function (item, index) {
      return "<tr><td>" + esc(item.name) + '<div class="qty"><button type="button" data-act="qty" data-index="' + index + '" data-dir="-1" aria-label="Fewer">−</button><span>' + item.qty + '</span><button type="button" data-act="qty" data-index="' + index + '" data-dir="1" aria-label="More">+</button></div></td><td>' + money(item.price * item.qty) + '<div><button type="button" class="textbtn" data-act="remove-line" data-index="' + index + '">Remove</button></div></td></tr>';
    }).join("") : "<tr><td colspan='2'>Add a line from the sample price book.</td></tr>";
    return '<form data-form="estimate" autocomplete="off">' +
      field("customerId", "Customer", '<select id="customerId" data-field="customerId">' + state.customers.map(function (person) {
        return '<option value="' + esc(person.id) + '"' + (person.id === draft.customerId ? " selected" : "") + ">" + esc(person.name) + "</option>";
      }).join("") + "</select>") +
      '<p class="hint">Sample price book for a ' + esc(cfg.trade) + " company. Not " + esc(cfg.name) + "'s rates.</p>" +
      '<div class="catalog">' + catalogButtons + "</div>" +
      '<table class="lines">' + lineRows + "</table>" +
      '<div class="total"><span>Total</span><b data-total="1">' + money(total(draft.items)) + "</b></div>" +
      field("note", "Note", '<textarea id="note" data-field="note">' + esc(draft.note || "") + "</textarea>") +
      '<div class="actions"><button type="submit" class="btn">Save estimate</button><button type="button" class="btn-ghost" data-act="close">Cancel</button></div></form>';
  }

  function lineTable(items) {
    return '<table class="lines">' + items.map(function (item) {
      return "<tr><td>" + esc(item.name) + " × " + item.qty + "</td><td>" + money(item.price * item.qty) + "</td></tr>";
    }).join("") + "</table>";
  }

  function estimateDetail(est) {
    var person = customer(est.customerId);
    var actions = est.status === "open"
      ? '<div class="actions"><button type="button" class="btn" data-act="convert" data-id="' + esc(est.id) + '">Convert to invoice</button><button type="button" class="btn-ghost" data-act="edit-estimate" data-id="' + esc(est.id) + '">Edit</button></div>'
      : '<p class="hint">Already converted' + (est.invoiceId ? " to an invoice" : "") + ".</p>";
    return '<p class="meta">' + esc(est.number) + " · " + esc(person ? person.name : "") + '</p><span class="chip static ' + statusClass(est.status) + '">' + esc(labelStatus(est.status)) + "</span>" + lineTable(est.items) + '<div class="total"><span>Total</span><b>' + money(total(est.items)) + "</b></div>" + actions;
  }

  function invoiceDetail(inv) {
    var person = customer(inv.customerId);
    var action = inv.status === "unpaid"
      ? '<div class="actions"><button type="button" class="btn" data-act="mark-paid" data-id="' + esc(inv.id) + '">Mark paid</button></div>'
      : '<p class="hint">Marked paid in this demo. No payment was processed.</p>';
    return '<p class="meta">' + esc(inv.number) + " · " + esc(person ? person.name : "") + '</p><span class="chip static ' + statusClass(inv.status) + '">' + esc(labelStatus(inv.status)) + "</span>" + lineTable(inv.items) + '<div class="total"><span>Total</span><b>' + money(total(inv.items)) + "</b></div>" + action;
  }

  function sheetHtml() {
    if (!sheet) return "";
    if (sheet.kind === "reset") {
      return sheetWrap("Reset demo", '<p>This clears changes saved in this browser and puts the sample customers, jobs, and invoices back.</p><div class="actions"><button type="button" class="btn" data-act="reset-confirm">Reset demo</button><button type="button" class="btn-ghost" data-act="close">Cancel</button></div>');
    }
    if (sheet.kind === "job") return sheetWrap(draft.id ? "Edit job" : "Add job", jobForm());
    if (sheet.kind === "customer-form") return sheetWrap(draft.id ? "Edit customer" : "Add customer", customerForm());
    if (sheet.kind === "customer") {
      var person = customer(sheet.id);
      if (!person) return "";
      return sheetWrap(person.name, customerDetail(person));
    }
    if (sheet.kind === "estimate-form") return sheetWrap(draft.id ? "Edit estimate" : "New estimate", estimateForm());
    if (sheet.kind === "estimate") {
      var est = state.estimates.find(function (row) { return row.id === sheet.id; });
      if (!est) return "";
      return sheetWrap(est.number, estimateDetail(est));
    }
    if (sheet.kind === "invoice") {
      var inv = state.invoices.find(function (row) { return row.id === sheet.id; });
      if (!inv) return "";
      return sheetWrap(inv.number, invoiceDetail(inv));
    }
    return "";
  }

  function render() {
    var copy = pageCopy();
    var title = document.getElementById("page-title");
    var sub = document.getElementById("page-sub");
    if (title) title.textContent = copy[0];
    if (sub) sub.textContent = copy[1];
    document.querySelectorAll("[data-nav]").forEach(function (btn) {
      var on = btn.dataset.nav === route;
      btn.classList.toggle("on", on);
      if (on) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    document.getElementById("view").innerHTML = viewHtml();
    document.getElementById("sheet").innerHTML = sheetHtml();
    var search = document.getElementById("q");
    if (search) {
      search.value = query;
      applyFilter();
    }
    if (route === "ai") paintAi();
  }

  function applyFilter() {
    var needle = query.trim().toLowerCase();
    document.querySelectorAll("[data-search]").forEach(function (row) {
      row.hidden = Boolean(needle) && row.dataset.search.indexOf(needle) === -1;
    });
  }

  function go(next) {
    route = next;
    sheet = null;
    render();
    window.scrollTo(0, 0);
    if (next === "ai") startAi(false);
  }

  function syncDraft() {
    if (!draft) return;
    document.querySelectorAll("[data-field]").forEach(function (node) {
      draft[node.dataset.field] = node.value;
    });
  }

  function saveJob() {
    syncDraft();
    if (!draft.customerId || !String(draft.issue || "").trim()) {
      toast("Add a customer and an issue");
      return;
    }
    var payload = {
      id: draft.id || nextId("j"),
      customerId: draft.customerId,
      tech: draft.tech || state.techs[0],
      dayOffset: Number(draft.dayOffset),
      time: draft.time || "09:00",
      issue: String(draft.issue).trim(),
      status: STATUSES.indexOf(draft.status) === -1 ? "Scheduled" : draft.status,
      notes: draft.notes || ""
    };
    var index = state.jobs.findIndex(function (job) { return job.id === payload.id; });
    if (index === -1) state.jobs.push(payload);
    else state.jobs[index] = payload;
    if (state.techs.indexOf(payload.tech) === -1) state.techs.push(payload.tech);
    save();
    sheet = null;
    render();
    toast("Job saved");
  }

  function saveCustomer() {
    syncDraft();
    if (!String(draft.name || "").trim() || !String(draft.address || "").trim()) {
      toast("Name and address are required");
      return;
    }
    var payload = {
      id: draft.id || nextId("c"),
      name: String(draft.name).trim(),
      phone: String(draft.phone || "").trim(),
      address: String(draft.address).trim(),
      notes: draft.notes || "",
      history: draft.history || []
    };
    var index = state.customers.findIndex(function (person) { return person.id === payload.id; });
    if (index === -1) state.customers.unshift(payload);
    else state.customers[index] = payload;
    save();
    sheet = { kind: "customer", id: payload.id };
    render();
    toast("Customer saved");
  }

  function saveEstimate() {
    syncDraft();
    if (!draft.customerId || !draft.items.length) {
      toast("Choose a customer and at least one line");
      return;
    }
    var existing = draft.id ? state.estimates.find(function (row) { return row.id === draft.id; }) : null;
    var payload = {
      id: draft.id || nextId("e"),
      number: existing ? existing.number : "EST-" + (4300 + state.seq),
      customerId: draft.customerId,
      status: existing ? existing.status : "open",
      items: draft.items.map(function (item) { return { name: item.name, price: item.price, qty: item.qty }; }),
      note: draft.note || "",
      invoiceId: existing ? existing.invoiceId : null
    };
    var index = state.estimates.findIndex(function (row) { return row.id === payload.id; });
    if (index === -1) state.estimates.unshift(payload);
    else state.estimates[index] = payload;
    save();
    moneyMode = "estimates";
    sheet = { kind: "estimate", id: payload.id };
    render();
    toast(payload.number + " saved");
  }

  function convertEstimate(id) {
    var est = state.estimates.find(function (row) { return row.id === id; });
    if (!est || est.status !== "open") return;
    var inv = {
      id: nextId("i"),
      number: "INV-" + (5700 + state.seq),
      customerId: est.customerId,
      estimateId: est.id,
      status: "unpaid",
      items: est.items.map(function (item) { return { name: item.name, price: item.price, qty: item.qty }; }),
      note: est.note || ""
    };
    est.status = "invoiced";
    est.invoiceId = inv.id;
    state.invoices.unshift(inv);
    save();
    moneyMode = "invoices";
    sheet = { kind: "invoice", id: inv.id };
    render();
    toast(inv.number + " created");
  }

  function markPaid(id) {
    var inv = state.invoices.find(function (row) { return row.id === id; });
    if (!inv || inv.status === "paid") return;
    inv.status = "paid";
    save();
    render();
    toast(inv.number + " marked paid");
  }

  function openEstimateForm(id, customerId) {
    var existing = id ? state.estimates.find(function (row) { return row.id === id; }) : null;
    if (existing && existing.status !== "open") {
      toast("That estimate is already invoiced");
      return;
    }
    draft = existing ? {
      id: existing.id,
      customerId: existing.customerId,
      note: existing.note || "",
      items: existing.items.map(function (item) { return { name: item.name, price: item.price, qty: item.qty }; })
    } : { id: null, customerId: customerId || (state.customers[0] && state.customers[0].id) || "", note: "", items: [] };
    sheet = { kind: "estimate-form" };
    render();
  }

  document.body.addEventListener("click", function (event) {
    var el = event.target.closest("[data-act]");
    if (!el) return;
    var act = el.dataset.act;
    if (act === "nav") return go(el.dataset.nav);
    if (act === "reset") { sheet = { kind: "reset" }; return render(); }
    if (act === "reset-confirm") {
      state = seed();
      save();
      sheet = null;
      route = "dashboard";
      query = "";
      jobsMode = "list";
      moneyMode = "estimates";
      aiShown = 0;
      clearInterval(aiTimer);
      render();
      return toast("Demo data restored");
    }
    if (act === "close") { sheet = null; return render(); }
    if (act === "status") {
      var job = state.jobs.find(function (row) { return row.id === el.dataset.id; });
      if (!job) return;
      job.status = STATUSES[(STATUSES.indexOf(job.status) + 1) % STATUSES.length];
      save();
      render();
      var who = customer(job.customerId);
      return toast((who ? who.name : "Job") + " · " + job.status);
    }
    if (act === "jobs-mode") { jobsMode = el.dataset.mode; return render(); }
    if (act === "money-mode") { moneyMode = el.dataset.mode; return render(); }
    if (act === "new-job" || act === "edit-job" || act === "job-for") {
      var current = act === "edit-job" ? state.jobs.find(function (row) { return row.id === el.dataset.id; }) : null;
      draft = current ? Object.assign({}, current) : {
        id: null,
        customerId: act === "job-for" ? el.dataset.id : (state.customers[0] && state.customers[0].id) || "",
        issue: issues()[0],
        tech: state.techs[0],
        dayOffset: 0,
        time: "09:00",
        status: "Scheduled",
        notes: ""
      };
      sheet = { kind: "job" };
      return render();
    }
    if (act === "delete-job") {
      syncDraft();
      state.jobs = state.jobs.filter(function (row) { return row.id !== draft.id; });
      save();
      sheet = null;
      render();
      return toast("Job removed");
    }
    if (act === "new-customer") {
      draft = { id: null, name: "", phone: "", address: "", notes: "", history: [] };
      sheet = { kind: "customer-form" };
      return render();
    }
    if (act === "open-customer") { sheet = { kind: "customer", id: el.dataset.id }; return render(); }
    if (act === "edit-customer") {
      var person = customer(el.dataset.id);
      if (!person) return;
      draft = Object.assign({}, person);
      sheet = { kind: "customer-form" };
      return render();
    }
    if (act === "delete-customer") {
      syncDraft();
      var id = draft.id;
      state.customers = state.customers.filter(function (row) { return row.id !== id; });
      state.jobs = state.jobs.filter(function (row) { return row.customerId !== id; });
      state.estimates = state.estimates.filter(function (row) { return row.customerId !== id; });
      state.invoices = state.invoices.filter(function (row) { return row.customerId !== id; });
      save();
      sheet = null;
      render();
      return toast("Customer removed from the demo");
    }
    if (act === "new-estimate") return openEstimateForm(null, null);
    if (act === "estimate-for") return openEstimateForm(null, el.dataset.id);
    if (act === "edit-estimate") return openEstimateForm(el.dataset.id, null);
    if (act === "open-estimate") { sheet = { kind: "estimate", id: el.dataset.id }; return render(); }
    if (act === "open-invoice") { sheet = { kind: "invoice", id: el.dataset.id }; return render(); }
    if (act === "add-line" || act === "remove-line" || act === "qty") {
      syncDraft();
      if (act === "add-line") {
        var src = catalog()[Number(el.dataset.index)];
        if (!src) return;
        var existing = draft.items.find(function (item) { return item.name === src.name; });
        if (existing) existing.qty += 1;
        else draft.items.push({ name: src.name, price: src.price, qty: 1 });
      } else if (act === "remove-line") {
        draft.items.splice(Number(el.dataset.index), 1);
      } else {
        var item = draft.items[Number(el.dataset.index)];
        if (item) item.qty = Math.max(1, item.qty + Number(el.dataset.dir));
      }
      return render();
    }
    if (act === "convert") return convertEstimate(el.dataset.id);
    if (act === "mark-paid") return markPaid(el.dataset.id);
    if (act === "replay-ai") return startAi(true);
  });

  document.body.addEventListener("input", function (event) {
    if (event.target.id === "q") {
      query = event.target.value;
      applyFilter();
      return;
    }
    if (draft && event.target.dataset.field) draft[event.target.dataset.field] = event.target.value;
  });

  document.body.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.dataset || !form.dataset.form) return;
    event.preventDefault();
    if (form.dataset.form === "job") saveJob();
    else if (form.dataset.form === "customer") saveCustomer();
    else if (form.dataset.form === "estimate") saveEstimate();
  });

  applyColors();
  shell();
  render();
})();
