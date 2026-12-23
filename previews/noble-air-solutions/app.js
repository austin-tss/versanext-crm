/* Noble Air Solutions field-service demo.
   Static, localStorage-backed, no sign-in. Records stay under
   vnxt-preview:noble-air-solutions. */
(function () {
  "use strict";

  var KEY = "vnxt-preview:noble-air-solutions";
  var VERSION = 4;
  var TODAY = window.NOBLE_TODAY || "2026-12-23";
  var HOURS = ["07:00","08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00"];
  var NAV = [
    ["dashboard", "Dashboard"],
    ["dispatch", "Dispatch"],
    ["csr", "Call booking"],
    ["customers", "Customers"],
    ["jobs", "Jobs"],
    ["pricebook", "Pricebook"],
    ["estimates", "Estimates"],
    ["invoices", "Invoices"],
    ["memberships", "Comfort Club"],
    ["marketing", "Marketing"],
    ["reports", "Reports"],
    ["ai", "VNXT AI"],
    ["switch", "Why switch"],
    ["settings", "Settings"]
  ];

  var state = load();
  var ui = {
    route: parseRoute(),
    q: "",
    role: "office",
    techId: "t-sam",
    dispatchView: "board",
    dispatchDate: TODAY,
    csrPhone: "",
    csrCustomerId: "",
    drawer: null,
    present: false,
    listening: false,
    transcript: "",
    aiLog: (state.receptionist || []).slice(),
    undo: null,
    map: null,
    timerJob: null,
    timerStart: 0,
    sigDirty: false
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === VERSION && parsed.jobs) return parsed;
      }
    } catch (e) {}
    var seed = window.NOBLE_SEED();
    localStorage.setItem(KEY, JSON.stringify(seed));
    return seed;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function resetDemo() {
    state = window.NOBLE_SEED();
    save();
    ui.aiLog = state.receptionist.slice();
    toast("Demo data restored");
    render();
  }

  function parseRoute() {
    var h = (location.hash || "#/dashboard").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    return { name: parts[0] || "dashboard", id: parts[1] || "", extra: parts[2] || "" };
  }
  function go(path) { location.hash = "#/" + path; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    return "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
  function money2(n) {
    return "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function uid(prefix) { return prefix + "-" + Math.random().toString(36).slice(2, 8); }
  function byId(list, id) { return (list || []).find(function (r) { return r.id === id; }); }
  function customer(id) { return byId(state.customers, id); }
  function loc(id) { return byId(state.locations, id); }
  function tech(id) { return byId(state.techs, id); }
  function job(id) { return byId(state.jobs, id); }
  function estimate(id) { return byId(state.estimates, id); }
  function invoice(id) { return byId(state.invoices, id); }
  function locsFor(cid) { return state.locations.filter(function (l) { return l.customerId === cid; }); }
  function jobsFor(cid) { return state.jobs.filter(function (j) { return j.customerId === cid; }); }
  function eqFor(lid) { return state.equipment.filter(function (e) { return e.locationId === lid; }); }
  function memberFor(cid) { return state.memberships.find(function (m) { return m.customerId === cid && m.status !== "cancelled"; }); }
  function invTotal(inv) { return inv.total != null ? inv.total : inv.items.reduce(function (s, it) { return s + it.qty * it.price; }, 0); }
  function daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 86400000);
  }
  function statusLabel(s) {
    return { scheduled: "Scheduled", enroute: "En route", onsite: "On site", done: "Done" }[s] || s;
  }
  function pill(status) {
    return '<span class="pill ' + esc(status) + '">' + esc(statusLabel(status) || status) + "</span>";
  }
  function addr(l) { return l ? l.address + ", " + l.city : ""; }
  function ageOf(year) { return 2026 - Number(year || 2026); }

  function toast(msg, undoFn) {
    var host = document.getElementById("toasts");
    while (host.children.length >= 3) host.removeChild(host.firstChild);
    var el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = "<span>" + esc(msg) + "</span>" + (undoFn ? '<button type="button">Undo</button>' : "");
    host.appendChild(el);
    var t = setTimeout(function () { el.remove(); }, 5200);
    if (undoFn) {
      el.querySelector("button").onclick = function () {
        clearTimeout(t);
        undoFn();
        el.remove();
      };
    }
  }

  function snapshotUndo(label, restore) {
    ui.undo = restore;
    toast(label, function () { restore(); save(); render(); toast("Restored"); });
  }

  /* ---------- metrics ---------- */
  function todaysJobs() { return state.jobs.filter(function (j) { return j.date === TODAY; }); }
  function todayRevenue() {
    return state.invoices.filter(function (i) { return i.issued === TODAY && i.status === "paid"; })
      .reduce(function (s, i) { return s + invTotal(i); }, 0) +
      state.invoices.filter(function (i) { return i.issued === TODAY; }).reduce(function (s, i) { return s + invTotal(i); }, 0) * 0;
  }
  function revenueOn(date) {
    return state.invoices.filter(function (i) { return i.issued === date; }).reduce(function (s, i) { return s + invTotal(i); }, 0);
  }
  function openEstimates() { return state.estimates.filter(function (e) { return e.status === "open"; }); }
  function arOpen() { return state.invoices.filter(function (i) { return i.status !== "paid"; }); }
  function arTotal() { return arOpen().reduce(function (s, i) { return s + invTotal(i); }, 0); }
  function utilization() {
    var techs = state.techs.length;
    var assigned = todaysJobs().filter(function (j) { return j.techId; }).length;
    var cap = techs * 5;
    return Math.min(100, Math.round((assigned / cap) * 100));
  }
  function memberCounts() {
    var c = { active: 0, renewal: 0, lapsed: 0 };
    state.memberships.forEach(function (m) { c[m.status] = (c[m.status] || 0) + 1; });
    return c;
  }
  function weekRevenue() {
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(TODAY + "T12:00:00");
      d.setDate(d.getDate() - i);
      var iso = d.toISOString().slice(0, 10);
      days.push({ iso: iso, label: d.toLocaleDateString("en-US", { weekday: "short" }), value: revenueOn(iso) });
    }
    return days;
  }

  /* ---------- shell ---------- */
  function render() {
    ui.route = parseRoute();
    if (ui.route.name === "tech") ui.role = "tech";
    var present = ui.route.name === "present";
    document.body.classList.toggle("tech", ui.role === "tech" && !present);
    var root = document.getElementById("app");
    if (present) {
      root.innerHTML = viewPresent(ui.route.id);
      bindPresent();
      return;
    }
    if (ui.role === "tech") {
      root.innerHTML = viewTechApp();
      bindTech();
      bindSig();
      return;
    }
    root.innerHTML =
      '<div class="shell">' +
        sidebar() +
        '<div class="main">' + topbar() + '<div class="content">' + viewOffice() + "</div></div>" +
      "</div>" +
      mobileNav() +
      (ui.drawer ? drawer() : "");
    bindOffice();
    if (ui.route.name === "dispatch" && ui.dispatchView === "map") initMap();
    bindSig();
  }

  function sidebar() {
    return '<aside class="sidebar" id="sidebar">' +
      '<div class="brand"><div class="mark">NA</div><div><b>Noble Air Solutions</b><small>Tallahassee · (850) 688-4466</small></div></div>' +
      '<nav class="nav">' + NAV.map(function (n) {
        return '<a href="#/' + n[0] + '" class="' + (ui.route.name === n[0] ? "on" : "") + '">' + n[1] + "</a>";
      }).join("") +
      '<a href="#/tech" id="goto-tech">Technician view</a></nav>' +
      '<div class="side-foot">Powered by <strong>VNXT</strong><br>A division of Tech Sourced Solutions</div>' +
    "</aside>";
  }

  function topbar() {
    var title = (NAV.find(function (n) { return n[0] === ui.route.name; }) || ["", "Noble Air"])[1];
    if (ui.route.name === "customers" && ui.route.id) title = "Customer";
    if (ui.route.name === "jobs" && ui.route.id) title = "Job";
    if (ui.route.name === "estimates" && ui.route.id) title = "Estimate";
    return '<header class="top">' +
      '<button class="btn ghost sm menu-btn" type="button" data-act="menu">Menu</button>' +
      "<h1>" + esc(title) + "</h1>" +
      '<div class="grow"></div>' +
      '<input class="search" id="q" type="text" placeholder="Search customers, jobs, invoices" value="' + esc(ui.q) + '">' +
      '<div class="role"><button type="button" class="on" data-act="role-office">Office</button><button type="button" data-act="role-tech">Tech</button></div>' +
      '<button class="btn ghost sm" type="button" data-act="reset">Reset demo data</button>' +
    "</header>";
  }

  function mobileNav() {
    var items = [["dashboard","Home"],["dispatch","Board"],["csr","Book"],["jobs","Jobs"],["ai","VNXT"]];
    return '<nav class="mobile-nav">' + items.map(function (n) {
      return '<a href="#/' + n[0] + '" class="' + (ui.route.name === n[0] ? "on" : "") + '">' + n[1] + "</a>";
    }).join("") + "</nav>";
  }

  function viewOffice() {
    var n = ui.route.name;
    if (n === "dashboard") return viewDashboard();
    if (n === "dispatch") return viewDispatch();
    if (n === "csr") return viewCsr();
    if (n === "customers") return ui.route.id ? viewCustomer(ui.route.id) : viewCustomers();
    if (n === "jobs") return ui.route.id ? viewJob(ui.route.id) : viewJobs();
    if (n === "pricebook") return viewPricebook();
    if (n === "estimates") return ui.route.id ? viewEstimate(ui.route.id) : viewEstimates();
    if (n === "invoices") return ui.route.id ? viewInvoice(ui.route.id) : viewInvoices();
    if (n === "memberships") return viewMemberships();
    if (n === "marketing") return viewMarketing();
    if (n === "reports") return viewReports();
    if (n === "ai") return viewAi();
    if (n === "switch") return viewSwitch();
    if (n === "settings") return viewSettings();
    if (n === "tech") { ui.role = "tech"; return viewDashboard(); }
    return viewDashboard();
  }

  /* ---------- views ---------- */
  function viewDashboard() {
    var jobs = todaysJobs();
    var mc = memberCounts();
    var week = weekRevenue();
    var max = Math.max.apply(null, week.map(function (d) { return d.value; }).concat([1]));
    var billedToday = revenueOn(TODAY);
    return '<div class="kpis">' +
      kpi("Today billed", money(billedToday), (function () { var n = jobs.filter(function (j) { return j.status === "done"; }).length; return n + (n === 1 ? " job done" : " jobs done"); })()) +
      kpi("Today's jobs", String(jobs.length), jobs.filter(function (j) { return !j.techId; }).length + " unassigned") +
      kpi("Open estimates", String(openEstimates().length), money(openEstimates().reduce(function (s, e) { return s + e.options.better.price; }, 0)) + " better-tier") +
      kpi("AR open", money(arTotal()), arOpen().length + " invoices") +
      kpi("Tech utilization", utilization() + "%", state.techs.length + " techs on the board") +
      kpi("Comfort Club", String(mc.active || 0), (mc.renewal || 0) + " renewals · " + (mc.lapsed || 0) + " lapsed") +
    "</div>" +
    '<div class="grid2">' +
      '<div class="card"><div class="between"><h2>Revenue this week</h2><span class="muted">Issued invoices</span></div>' +
        '<div class="bars">' + week.map(function (d) {
          return '<div class="bar" style="height:' + Math.max(6, Math.round((d.value / max) * 140)) + 'px" title="' + money(d.value) + '"><span>' + d.label + "</span></div>";
        }).join("") + "</div><div class='legend'>Hover a bar for the dollar amount.</div></div>" +
      '<div class="card"><h2>Live board</h2><div class="list">' + jobs.slice(0, 6).map(jobItem).join("") +
        '</div><p style="margin-top:10px"><a href="#/dispatch">Open dispatch</a></p></div>' +
    "</div>" +
    '<div class="grid3" style="margin-top:14px">' +
      '<div class="card"><h2>Needs attention</h2>' +
        openEstimates().slice(0, 3).map(function (e) {
          var c = customer(e.customerId);
          return '<div class="item" data-go="estimates/' + e.id + '"><div><b>' + esc(c && c.name) + "</b><small>" + esc(e.title) + "</small></div>" + pill("open") + "</div>";
        }).join("") +
        arOpen().slice(0, 2).map(function (i) {
          var c = customer(i.customerId);
          return '<div class="item" data-go="invoices/' + i.id + '"><div><b>' + esc(c && c.name) + "</b><small>Open " + money2(invTotal(i)) + "</small></div>" + pill("overdue") + "</div>";
        }).join("") +
      "</div>" +
      '<div class="card"><h2>Activity</h2>' + state.activity.slice(0, 6).map(function (a) {
        return "<p style='margin:0 0 8px'><small class='muted'>" + esc(a.at) + "</small><br>" + esc(a.text) + "</p>";
      }).join("") + "</div>" +
      '<div class="card"><h2>VNXT</h2><p class="muted">Speak a booking, a job note, or a follow-up. VNXT writes it into the board.</p>' +
        '<p style="margin-top:12px"><a class="btn" href="#/ai">Open VNXT AI</a></p></div>' +
    "</div>";
  }
  function kpi(label, value, sub) {
    return '<div class="kpi"><span>' + esc(label) + "</span><b>" + esc(value) + "</b><small>" + esc(sub) + "</small></div>";
  }
  function jobItem(j) {
    var c = customer(j.customerId);
    var t = tech(j.techId);
    return '<div class="item" data-go="jobs/' + j.id + '"><div><b>' + esc(c && c.name) + "</b><small>" + esc(j.start) + " · " + esc(j.issue) + (t ? " · " + t.name : " · Unassigned") + "</small></div>" + pill(j.techId ? j.status : "unassigned") + "</div>";
  }

  function viewDispatch() {
    var date = ui.dispatchDate;
    var dayJobs = state.jobs.filter(function (j) { return j.date === date; });
    var unassigned = dayJobs.filter(function (j) { return !j.techId; });
    return '<div class="between" style="margin-bottom:12px">' +
      '<div class="row"><input type="date" id="dispatch-date" value="' + esc(date) + '">' +
      '<button class="btn ghost sm" data-act="dispatch-board">Board</button>' +
      '<button class="btn ghost sm" data-act="dispatch-map">Map</button></div>' +
      '<div class="legend"><span><i class="dot" style="background:var(--sched)"></i>Scheduled</span><span><i class="dot" style="background:var(--enroute)"></i>En route</span><span><i class="dot" style="background:var(--onsite)"></i>On site</span><span><i class="dot" style="background:var(--done)"></i>Done</span></div>' +
    "</div>" +
    (ui.dispatchView === "map"
      ? '<div id="map"></div><p class="muted" style="margin-top:8px">Pins are today\'s jobs. Shop is Hartsfield Rd.</p>'
      : '<div class="dispatch-wrap"><div class="card queue"><h2>Unassigned</h2>' +
          (unassigned.length ? unassigned.map(chip).join("") : '<p class="muted">Queue is clear.</p>') +
          "<h2 style='margin-top:14px'>All jobs</h2>" + dayJobs.map(chip).join("") +
        "</div><div class='board'>" + boardHtml(dayJobs) + "</div></div>");
  }
  function chip(j) {
    var c = customer(j.customerId);
    var cls = j.techId ? j.status : "unassigned";
    return '<div class="jobchip ' + cls + '" draggable="true" data-job="' + j.id + '"><b>' + esc(c && c.name) + "</b>" + esc(j.start) + " · " + esc(j.issue) + "</div>";
  }
  function boardHtml(dayJobs) {
    var head = '<div class="grid-head"><div>Tech</div>' + HOURS.map(function (h) { return "<div>" + h + "</div>"; }).join("") + "</div>";
    var rows = state.techs.map(function (t) {
      return '<div class="grid-row"><div class="techname">' + esc(t.name) + "<br><small class='muted'>" + esc(t.title) + "</small></div>" +
        HOURS.map(function (h) {
          var hits = dayJobs.filter(function (j) { return j.techId === t.id && (j.start || "").slice(0, 2) === h.slice(0, 2); });
          return '<div class="slot" data-tech="' + t.id + '" data-hour="' + h + '">' + hits.map(function (j) {
            var c = customer(j.customerId);
            return '<div class="placed ' + j.status + '" draggable="true" data-job="' + j.id + '">' + esc(c && c.name) + "<br>" + esc(j.type) + "</div>";
          }).join("") + "</div>";
        }).join("") + "</div>";
    }).join("");
    return head + rows;
  }

  function viewCsr() {
    var phone = ui.csrPhone;
    var digits = phone.replace(/\D/g, "");
    var matches = !digits ? [] : state.customers.filter(function (c) { return c.phone.replace(/\D/g, "").indexOf(digits) !== -1; });
    var c = ui.csrCustomerId ? customer(ui.csrCustomerId) : matches[0];
    var history = c ? jobsFor(c.id).slice().sort(function (a, b) { return b.date.localeCompare(a.date); }) : [];
    return '<div class="grid2"><div class="card"><h2>Incoming call</h2>' +
      '<label class="f">Caller phone</label><input id="csr-phone" type="tel" placeholder="(850) 555-0148" value="' + esc(phone) + '">' +
      '<div class="list" style="margin-top:12px">' + matches.map(function (m) {
        return '<div class="item" data-csr="' + m.id + '"><div><b>' + esc(m.name) + "</b><small>" + esc(m.phone) + " · " + esc(m.source) + "</small></div>" + (m.member ? pill("done") : "") + "</div>";
      }).join("") + (digits && !matches.length ? '<p class="muted">No match. Book as a new customer below.</p>' : "") + "</div>" +
      (c ? customerBrief(c) : "") +
      "</div><div class='card'><h2>Book in a few taps</h2>" + bookForm(c) +
      (c ? "<h2 style='margin-top:16px'>History</h2>" + history.slice(0, 6).map(jobItem).join("") : "") +
      "</div></div>";
  }
  function customerBrief(c) {
    var m = memberFor(c.id);
    var ls = locsFor(c.id);
    return '<div style="margin-top:14px"><h2>' + esc(c.name) + "</h2><p class='muted'>" + esc(c.notes) + "</p>" +
      "<p>" + (m ? "Comfort Club · " + m.status : "Not a member") + " · " + ls.length + " location(s)</p>" +
      ls.map(function (l) {
        return "<p><b>" + esc(l.label) + "</b> · " + esc(addr(l)) + "</p>" + eqFor(l.id).map(function (e) {
          return "<small class='muted'>" + esc(e.make + " " + e.model + " · " + e.year + " · " + e.serial) + "</small><br>";
        }).join("");
      }).join("") + "</div>";
  }
  function bookForm(c) {
    var ls = c ? locsFor(c.id) : [];
    return '<form id="book-form">' +
      '<label class="f">Customer name</label><input name="name" value="' + esc(c ? c.name : "") + '" required>' +
      '<label class="f">Phone</label><input name="phone" value="' + esc(c ? c.phone : ui.csrPhone) + '" required>' +
      '<label class="f">Location</label>' + (ls.length
        ? '<select name="locationId">' + ls.map(function (l) { return '<option value="' + l.id + '">' + esc(l.label + " · " + l.address) + "</option>"; }).join("") + "</select>"
        : '<input name="address" placeholder="Street address" required>') +
      '<label class="f">Issue</label><select name="issue"><option>No heat</option><option>AC not cooling</option><option>Comfort Club tune-up</option><option>Replacement consult</option><option>Thermostat issue</option><option>Weak airflow</option></select>' +
      '<label class="f">When</label><div class="row"><input type="date" name="date" value="' + TODAY + '"><input type="time" name="start" value="09:00"></div>' +
      '<label class="f">Assign tech</label><select name="techId"><option value="">Unassigned queue</option>' + state.techs.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + "</option>"; }).join("") + "</select>" +
      '<p style="margin-top:12px"><button class="btn block" type="submit">Book job</button></p></form>';
  }

  function viewCustomers() {
    var q = ui.q.toLowerCase();
    var rows = state.customers.filter(function (c) {
      return !q || (c.name + c.phone + c.email).toLowerCase().indexOf(q) !== -1;
    });
    return '<div class="card"><table><thead><tr><th>Customer</th><th>Phone</th><th>Source</th><th>Club</th><th>Locations</th></tr></thead><tbody>' +
      rows.map(function (c) {
        return '<tr class="click" data-go="customers/' + c.id + '"><td><b>' + esc(c.name) + "</b></td><td>" + esc(c.phone) + "</td><td>" + esc(c.source) + "</td><td>" + (c.member ? "Member" : "—") + "</td><td>" + locsFor(c.id).length + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function viewCustomer(id) {
    var c = customer(id);
    if (!c) return "<p>Customer not found.</p>";
    var m = memberFor(id);
    return '<p><a href="#/customers">← Customers</a></p><div class="grid2"><div class="card"><div class="between"><h2>' + esc(c.name) + "</h2>" +
      '<button class="btn danger sm" data-act="del-customer" data-id="' + c.id + '">Remove</button></div>' +
      "<p>" + esc(c.phone) + " · " + esc(c.email) + "</p><p class='muted'>" + esc(c.notes) + "</p>" +
      "<p>Lead source: " + esc(c.source) + (m ? " · Comfort Club " + m.status : "") + "</p>" +
      '<div class="row" style="margin-top:10px"><a class="btn sm" href="#/csr">Book job</a><a class="btn ghost sm" href="#/estimates">Estimates</a></div></div>' +
      '<div class="card"><h2>Notes</h2><textarea id="cust-notes" data-id="' + c.id + '">' + esc(c.notes) + "</textarea></div></div>" +
      locsFor(id).map(function (l) {
        return '<div class="card" style="margin-top:14px"><h2>' + esc(l.label) + " · " + esc(addr(l)) + "</h2>" +
          "<h3 style='margin:8px 0'>Equipment</h3>" + (eqFor(l.id).map(function (e) {
            return "<p><b>" + esc(e.type) + "</b> · " + esc(e.make + " " + e.model) + "<br><small class='muted'>Serial " + esc(e.serial) + " · Installed " + e.year + " · Age " + ageOf(e.year) + " yrs · Warranty " + esc(e.warranty) + "</small></p>";
          }).join("") || "<p class='muted'>No equipment on file.</p>") +
          '<div class="photo-ph">Photo placeholder — equipment and install shots live here</div></div>';
      }).join("") +
      '<div class="card" style="margin-top:14px"><h2>Service history</h2>' + jobsFor(id).map(jobItem).join("") + "</div>";
  }

  function viewJobs() {
    var q = ui.q.toLowerCase();
    var rows = state.jobs.filter(function (j) {
      var c = customer(j.customerId);
      return !q || ((c && c.name) + j.issue + j.type).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) { return (b.date + b.start).localeCompare(a.date + a.start); });
    return '<div class="card"><table><thead><tr><th>When</th><th>Customer</th><th>Issue</th><th>Tech</th><th>Status</th></tr></thead><tbody>' +
      rows.map(function (j) {
        var c = customer(j.customerId);
        var t = tech(j.techId);
        return '<tr class="click" data-go="jobs/' + j.id + '"><td>' + esc(j.date + " " + j.start) + "</td><td>" + esc(c && c.name) + "</td><td>" + esc(j.issue) + "</td><td>" + esc(t ? t.name : "Unassigned") + "</td><td>" + pill(j.techId ? j.status : "unassigned") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function viewJob(id) {
    var j = job(id);
    if (!j) return "<p>Job not found.</p>";
    var c = customer(j.customerId);
    var l = loc(j.locationId);
    var t = tech(j.techId);
    return '<p><a href="#/jobs">← Jobs</a></p><div class="grid2"><div class="card"><div class="between"><h2>' + esc(c && c.name) + "</h2>" + pill(j.techId ? j.status : "unassigned") + "</div>" +
      "<p>" + esc(j.issue) + "</p><p class='muted'>" + esc(addr(l)) + " · " + esc(j.date + " " + j.start) + " · " + esc(t ? t.name : "Unassigned") + "</p>" +
      '<div class="row" style="margin:10px 0">' +
        ["scheduled","enroute","onsite","done"].map(function (s) {
          return '<button class="btn ghost sm" data-act="status" data-id="' + j.id + '" data-status="' + s + '">' + statusLabel(s) + "</button>";
        }).join("") +
        '<button class="btn danger sm" data-act="del-job" data-id="' + j.id + '">Remove job</button></div>' +
      "<h2>Checklist</h2>" + j.checklist.map(function (ck, i) {
        return '<label class="check"><input type="checkbox" data-act="check" data-id="' + j.id + '" data-i="' + i + '"' + (ck.done ? " checked" : "") + "> " + esc(ck.label) + "</label>";
      }).join("") +
      "<h2 style='margin-top:12px'>Notes</h2><textarea data-act='job-notes' data-id='" + j.id + "'>" + esc(j.notes) + "</textarea>" +
      "<h2 style='margin-top:12px'>Parts used</h2>" + (j.parts.length ? j.parts.map(function (p) { return "<p>" + esc(p.name) + " × " + p.qty + "</p>"; }).join("") : "<p class='muted'>None yet.</p>") +
      '<div class="row"><select id="part-pick">' + state.pricebook.filter(function (p) { return p.type === "part"; }).map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + "</option>"; }).join("") + '</select><button class="btn sm" data-act="add-part" data-id="' + j.id + '">Add part</button></div>' +
      "</div><div class='card'><h2>Time tracking</h2><p id='timer-label'>" + timeSummary(j) + "</p>" +
      '<div class="row"><button class="btn sm" data-act="timer-start" data-id="' + j.id + '">Start</button><button class="btn ghost sm" data-act="timer-stop" data-id="' + j.id + '">Stop</button></div>' +
      "<h2 style='margin-top:14px'>Photos</h2><div class='photo-ph'>Photo placeholder</div>" +
      '<button class="btn ghost sm" style="margin-top:8px" data-act="add-photo" data-id="' + j.id + '">Add photo placeholder</button>' +
      "<h2 style='margin-top:14px'>Customer signature</h2><canvas class='sig' id='sig' width='420' height='160'></canvas>" +
      '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="save-sig" data-id="' + j.id + '">Save signature</button><button class="btn ghost sm" data-act="clear-sig">Clear</button></div>' +
      (j.signature ? "<p class='muted'>Signature on file.</p>" : "") +
      '<p style="margin-top:12px"><a class="btn" href="#/estimates">Build estimate</a></p>' +
      "</div></div>";
  }
  function timeSummary(j) {
    var mins = (j.timeLogs || []).reduce(function (s, t) { return s + (t.mins || 0); }, 0);
    return mins ? mins + " minutes logged" : "No time logged yet";
  }

  function viewPricebook() {
    var cats = {};
    state.pricebook.forEach(function (p) { (cats[p.cat] = cats[p.cat] || []).push(p); });
    return Object.keys(cats).map(function (cat) {
      return '<div class="card" style="margin-bottom:12px"><h2>' + esc(cat) + "</h2><table><thead><tr><th>Item</th><th>Type</th><th>Price</th></tr></thead><tbody>" +
        cats[cat].map(function (p) {
          return "<tr><td>" + esc(p.name) + "</td><td>" + esc(p.type) + "</td><td>" + money2(p.price) + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }).join("");
  }

  function viewEstimates() {
    return '<div class="between" style="margin-bottom:12px"><p class="muted">Good / Better / Best with monthly payment.</p>' +
      '<button class="btn" data-act="new-estimate">New estimate</button></div>' +
      '<div class="card"><table><thead><tr><th>Estimate</th><th>Customer</th><th>Better</th><th>Status</th></tr></thead><tbody>' +
      state.estimates.map(function (e) {
        var c = customer(e.customerId);
        return '<tr class="click" data-go="estimates/' + e.id + '"><td>' + esc(e.title) + "</td><td>" + esc(c && c.name) + "</td><td>" + money(e.options.better.price) + "</td><td>" + pill(e.status === "approved" ? "done" : "open") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function viewEstimate(id) {
    var e = estimate(id);
    if (!e) return "<p>Estimate not found.</p>";
    var c = customer(e.customerId);
    return '<p><a href="#/estimates">← Estimates</a></p><div class="card"><div class="between"><h2>' + esc(e.title) + "</h2>" +
      '<a class="btn" href="#/present/' + e.id + '">Customer view</a></div>' +
      "<p class='muted'>" + esc(c && c.name) + " · Financing " + e.financingApr + "% APR · " + e.financingMonths + " months</p>" +
      '<div class="row" style="margin:10px 0"><label>APR <input type="number" id="est-apr" value="' + e.financingApr + '" style="width:90px"></label>' +
      '<label>Months <input type="number" id="est-mo" value="' + e.financingMonths + '" style="width:90px"></label>' +
      '<button class="btn ghost sm" data-act="recalc-est" data-id="' + e.id + '">Update payments</button></div>' +
      gbbHtml(e, false) +
      (e.signature ? "<p>Approved by " + esc(e.signature) + " · " + esc(e.selected) + "</p>" : "") +
      "</div>";
  }
  function gbbHtml(e, present) {
    return '<div class="gbb">' + ["good","better","best"].map(function (k) {
      var o = e.options[k];
      return '<div class="tier ' + k + '"><h3>' + esc(o.name) + '</h3><div class="price">' + money(o.price) + "</div>" +
        "<p class='muted'>" + money2(o.monthly) + "/mo</p><ul>" + o.items.map(function (it) { return "<li>" + esc(it) + "</li>"; }).join("") + "</ul>" +
        (present ? '<p style="margin-top:12px"><button class="btn block" data-act="pick-tier" data-id="' + e.id + '" data-tier="' + k + '">Choose ' + esc(o.name) + "</button></p>" : "") +
        "</div>";
    }).join("") + "</div>";
  }

  function viewPresent(id) {
    var e = estimate(id);
    if (!e) return "<div class='present'><p>Estimate not found.</p></div>";
    var c = customer(e.customerId);
    return '<div class="present"><div class="present-hero"><p>Noble Air Solutions</p><h2 style="font-family:Fraunces,Georgia,serif;font-size:32px;margin:6px 0">' + esc(e.title) + "</h2>" +
      "<p>Prepared for " + esc(c && c.name) + " · Upfront options, no surprises.</p></div>" +
      gbbHtml(e, true) +
      '<div class="card" style="margin-top:14px"><h2>Approve with signature</h2><p class="muted">Selected: ' + esc(e.selected || "none yet") + "</p>" +
      '<canvas class="sig" id="sig" width="640" height="160"></canvas>' +
      '<div class="row" style="margin-top:8px"><button class="btn" data-act="approve-est" data-id="' + e.id + '">Approve estimate</button>' +
      '<a class="btn ghost" href="#/estimates/' + e.id + '">Back to office</a></div></div>' +
      '<p class="muted" style="margin-top:16px;text-align:center">Powered by VNXT · A division of Tech Sourced Solutions</p></div>';
  }

  function viewInvoices() {
    var buckets = { current: 0, d30: 0, d60: 0, d90: 0 };
    arOpen().forEach(function (i) {
      var age = daysBetween(i.due, TODAY);
      var t = invTotal(i);
      if (age <= 0) buckets.current += t;
      else if (age <= 30) buckets.d30 += t;
      else if (age <= 60) buckets.d60 += t;
      else buckets.d90 += t;
    });
    return '<div class="aging" style="margin-bottom:12px">' +
      "<div><span class='muted'>Current</span><b>" + money(buckets.current) + "</b></div>" +
      "<div><span class='muted'>1–30</span><b>" + money(buckets.d30) + "</b></div>" +
      "<div><span class='muted'>31–60</span><b>" + money(buckets.d60) + "</b></div>" +
      "<div><span class='muted'>61+</span><b>" + money(buckets.d90) + "</b></div></div>" +
      '<div class="card"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th>Total</th><th>Status</th></tr></thead><tbody>' +
      state.invoices.map(function (i) {
        var c = customer(i.customerId);
        return '<tr class="click" data-go="invoices/' + i.id + '"><td>' + esc(i.id.toUpperCase()) + "</td><td>" + esc(c && c.name) + "</td><td>" + esc(i.issued) + "</td><td>" + money2(invTotal(i)) + "</td><td>" + pill(i.status === "paid" ? "paid" : "open") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function viewInvoice(id) {
    var i = invoice(id);
    if (!i) return "<p>Invoice not found.</p>";
    var c = customer(i.customerId);
    return '<p><a href="#/invoices">← Invoices</a></p><div class="card"><div class="between"><h2>' + esc(i.id.toUpperCase()) + "</h2>" + pill(i.status === "paid" ? "paid" : "open") + "</div>" +
      "<p>" + esc(c && c.name) + " · Issued " + esc(i.issued) + " · Due " + esc(i.due) + "</p>" +
      "<table><tbody>" + i.items.map(function (it) { return "<tr><td>" + esc(it.name) + "</td><td>" + it.qty + "</td><td>" + money2(it.price) + "</td></tr>"; }).join("") +
      "<tr><td><b>Total</b></td><td></td><td><b>" + money2(invTotal(i)) + "</b></td></tr></tbody></table>" +
      (i.status === "paid"
        ? "<p>Paid by " + esc(i.method) + "</p>"
        : '<div class="row" style="margin-top:12px"><button class="btn" data-act="pay" data-id="' + i.id + '" data-method="card">Mark paid · card</button>' +
          '<button class="btn ghost" data-act="pay" data-id="' + i.id + '" data-method="check">Check</button>' +
          '<button class="btn ghost" data-act="pay" data-id="' + i.id + '" data-method="financing">Financing</button></div>') +
      "</div>";
  }

  function viewMemberships() {
    return '<div class="card" style="margin-bottom:12px"><div class="between"><h2>Noble Comfort Club · $16/mo</h2>' +
      '<button class="btn" data-act="gen-visits">Generate due tune-ups</button></div>' +
      "<p class='muted'>Annual AC tune-up, annual heating tune-up, priority scheduling, 15% off repairs, no after-hours fees.</p></div>" +
      '<div class="card"><table><thead><tr><th>Member</th><th>Renews</th><th>Status</th><th>Visits</th></tr></thead><tbody>' +
      state.memberships.map(function (m) {
        var c = customer(m.customerId);
        var due = m.visits.filter(function (v) { return !v.done; }).length;
        return "<tr><td>" + esc(c && c.name) + "</td><td>" + esc(m.renew) + "</td><td>" + pill(m.status === "active" ? "done" : m.status === "renewal" ? "open" : "overdue") + "</td><td>" + due + " open · " +
          '<button class="btn ghost sm" data-act="renew-m" data-id="' + m.id + '">Renew</button></td></tr>';
      }).join("") + "</tbody></table></div>";
  }

  function viewMarketing() {
    return '<div class="grid2"><div class="card"><h2>Campaigns</h2><table><thead><tr><th>Campaign</th><th>Booked</th><th>Revenue</th><th>ROI</th></tr></thead><tbody>' +
      state.campaigns.map(function (c) {
        var roi = c.cost ? ((c.revenue - c.cost) / c.cost) : 0;
        return "<tr><td>" + esc(c.name) + "<br><small class='muted'>" + esc(c.channel) + "</small></td><td>" + c.booked + "</td><td>" + money(c.revenue) + "</td><td>" + roi.toFixed(1) + "x</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="card"><h2>Lead source ROI</h2><table><thead><tr><th>Source</th><th>Leads</th><th>Jobs</th><th>Revenue</th></tr></thead><tbody>' +
      state.leads.map(function (l) { return "<tr><td>" + esc(l.source) + "</td><td>" + l.leads + "</td><td>" + l.jobs + "</td><td>" + money(l.revenue) + "</td></tr>"; }).join("") +
      "</tbody></table></div></div>" +
      '<div class="grid2" style="margin-top:14px"><div class="card"><h2>Review requests</h2>' +
      state.reviews.map(function (r) {
        var c = customer(r.customerId);
        return '<div class="item"><div><b>' + esc(c && c.name) + "</b><small>" + esc(r.status) + (r.stars ? " · " + r.stars + " stars" : "") + "</small></div>" +
          (r.status !== "received" ? '<button class="btn sm" data-act="send-review" data-id="' + r.id + '">Send request</button>' : pill("done")) + "</div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>Missed-call text-back</h2>' +
      state.missedCalls.map(function (m) {
        return '<div class="item"><div><b>' + esc(m.name) + "</b><small>" + esc(m.phone) + " · " + esc(m.at) + "</small></div>" +
          (m.texted ? pill("done") : '<button class="btn sm" data-act="text-back" data-id="' + m.id + '">Text back</button>') + "</div>";
      }).join("") +
      '<p style="margin-top:10px"><button class="btn ghost" data-act="sim-missed">Simulate missed call</button></p></div></div>';
  }

  function viewReports() {
    var byTech = {};
    state.techs.forEach(function (t) { byTech[t.id] = 0; });
    state.jobs.filter(function (j) { return j.status === "done" && j.invoiceId; }).forEach(function (j) {
      var inv = invoice(j.invoiceId);
      if (inv && j.techId) byTech[j.techId] += invTotal(inv);
    });
    var byType = {};
    state.jobs.forEach(function (j) { byType[j.type] = (byType[j.type] || 0) + 1; });
    var closed = state.estimates.filter(function (e) { return e.status === "approved"; }).length;
    var closeRate = state.estimates.length ? Math.round((closed / state.estimates.length) * 100) : 0;
    var paid = state.invoices.filter(function (i) { return i.status === "paid"; });
    var avg = paid.length ? paid.reduce(function (s, i) { return s + invTotal(i); }, 0) / paid.length : 0;
    var sold = state.memberships.length;
    var conv = Math.round((sold / state.customers.length) * 100);
    var maxT = Math.max.apply(null, Object.keys(byTech).map(function (k) { return byTech[k]; }).concat([1]));
    return '<div class="kpis">' + kpi("Close rate", closeRate + "%", closed + " approved estimates") +
      kpi("Average ticket", money(avg), paid.length + " paid invoices") +
      kpi("Membership conversion", conv + "%", sold + " of " + state.customers.length + " customers") +
      kpi("Open AR", money(arTotal()), "See invoices") + "</div>" +
      '<div class="grid2"><div class="card"><h2>Revenue by tech</h2>' +
      state.techs.map(function (t) {
        var v = byTech[t.id] || 0;
        return "<p>" + esc(t.name) + " · " + money(v) + "</p><div style='background:var(--soft);border-radius:8px;height:10px;margin-bottom:10px'><div style='width:" + Math.round((v / maxT) * 100) + "%;background:var(--blue);height:10px;border-radius:8px'></div></div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>Jobs by type</h2>' + Object.keys(byType).map(function (k) {
        return "<p>" + esc(k) + " · " + byType[k] + "</p>";
      }).join("") + "</div></div>";
  }

  function viewAi() {
    return '<div class="grid2"><div class="card" style="text-align:center"><div class="ai-orb' + (ui.listening ? " rec" : "") + '">VNXT</div>' +
      "<h2>Voice-first VNXT</h2><p class='muted'>Speak or type. VNXT creates jobs, notes, and follow-ups.</p>" +
      '<p style="margin:12px 0"><button class="btn" data-act="listen">' + (ui.listening ? "Stop" : "Talk to VNXT") + "</button></p>" +
      '<textarea id="ai-text" placeholder="Example: Book a no-heat job for Derek Shaw tomorrow at 8. Or: Note on Sam job — found failed heat strip.">' + esc(ui.transcript) + "</textarea>" +
      '<p style="margin-top:10px"><button class="btn navy" data-act="run-ai">Run VNXT</button></p>' +
      '<p class="muted" style="margin-top:8px">Try: “Follow up with James Okonkwo tomorrow” or “Book tune-up for Hannah Cole”.</p></div>' +
      '<div class="card"><h2>AI receptionist</h2><p class="muted">After-hours mock. VNXT answers as Noble Air.</p>' +
      '<div class="list" style="margin-top:10px">' + ui.aiLog.map(function (m) {
        return '<div class="item"><div><b>' + (m.from === "ai" ? "VNXT" : "Caller") + "</b><small>" + esc(m.text) + "</small></div></div>";
      }).join("") + "</div>" +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="rx-heat">Caller: no heat</button>' +
      '<button class="btn ghost sm" data-act="rx-book">Book the caller</button>' +
      '<button class="btn ghost sm" data-act="rx-reset">Reset script</button></div></div></div>';
  }

  function viewSwitch() {
    return '<div class="switch-hero"><p>VersaNext for Noble Air Solutions</p><h2>Why switch from ServiceTitan</h2>' +
      "<p>A shop-sized system that keeps dispatch, Comfort Club, estimates, and the truck on one fast screen. Built as a VersaNext demo — VNXT, a division of Tech Sourced Solutions.</p></div>" +
      '<div class="card"><table class="compare"><thead><tr><th></th><th>ServiceTitan</th><th>This VNXT app</th></tr></thead><tbody>' +
      row("Pricing", "Not published. Quote-based, per technician. Packages on the public site are Core, Demand AI, Field AI, and MAX. Marketing, phones, and other Pro products have been sold as add-ons.", "Quoted for this shop. Dispatch, pricebook, memberships, marketing, and VNXT are in the same app.") +
      row("Contract", "Public reviews and ServiceTitan’s terms describe multi-year agreements, auto-renewal, and early-exit fees tied to remaining payments.", "A VersaNext build for Noble Air, scoped to how this team already works.") +
      row("Setup time", "G2 and Capterra reviewers often cite a steep learning curve and implementations measured in weeks, including pricebook and membership setup.", "This demo is already loaded with Tallahassee customers, Comfort Club, and today’s board. A live cutover is a data import, not a new operating system.") +
      row("Ease of use", "Reviewers describe many clicks between booking, dispatch, and the job, plus a mobile app that is harder to learn.", "Call booking is phone lookup plus a few taps. The tech view is built for a 390px phone.") +
      row("Speed", "Dispatchers on public forums report the board slowing down after hours of use.", "Static app, local data, no waiting on a heavy cloud UI for this demo.") +
      row("Memberships", "Residential memberships have been listed on higher packages; recurring visits and renewals still need office follow-up.", "Comfort Club at $16/mo with auto-generated tune-ups and renewal tracking.") +
      row("Estimates", "Pricebook and proposals are core, often with extra presentation tools.", "Good / Better / Best, monthly payment, customer e-sign.") +
      row("AI", "Newer packages add Demand AI and Field AI on top of the core platform.", "VNXT voice notes, job updates, and an after-hours receptionist mock — included in this demo.") +
      "</tbody></table>" +
      "<p class='muted' style='margin-top:12px'>ServiceTitan does not publish list prices. Third-party blogs sometimes quote per-tech ranges; those figures are not confirmed by ServiceTitan and are omitted here. Feature notes come from ServiceTitan’s public pricing and help pages plus recurring themes in G2, Capterra, and contractor reviews.</p></div>";
  }
  function row(k, a, b) {
    return "<tr><td><b>" + esc(k) + "</b></td><td>" + a + "</td><td>" + b + "</td></tr>";
  }

  function viewSettings() {
    return '<div class="card"><h2>Demo settings</h2><p>Shop: ' + esc(state.shop.address) + "</p><p>" + esc(state.shop.phone) + " · " + esc(state.shop.email) + "</p>" +
      "<p class='muted'>Records stay in this browser under vnxt-preview:noble-air-solutions. Nothing is sent to a server.</p>" +
      '<p style="margin-top:12px"><button class="btn" data-act="reset">Reset demo data</button></p>' +
      "<p class='muted' style='margin-top:16px'>Powered by VNXT · A division of Tech Sourced Solutions</p></div>";
  }

  function drawer() { return ""; }

  /* ---------- tech ---------- */
  function viewTechApp() {
    var n = ui.route.name;
    var body = n === "jobs" && ui.route.id ? techJob(ui.route.id)
      : n === "jobs" ? techJobList()
      : n === "ai" ? viewAi()
      : n === "estimates" && ui.route.id ? viewEstimate(ui.route.id)
      : n === "invoices" && ui.route.id ? viewInvoice(ui.route.id)
      : techDay();
    var t = tech(ui.techId);
    return '<div class="tech-app"><div class="tech-top"><div class="between"><div><small>Noble Air · ' + esc(t && t.name) + '</small><h1>' + (n === "jobs" && ui.route.id ? "Job" : "My day") + "</h1></div>" +
      '<button class="btn ghost sm" data-act="role-office">Office</button></div></div>' +
      '<div class="tech-body">' + body + "</div>" +
      '<nav class="tech-nav"><button data-go="tech" class="' + (n === "tech" || n === "dashboard" ? "on" : "") + '">My day</button>' +
      '<button data-go="jobs" class="' + (n === "jobs" ? "on" : "") + '">Jobs</button>' +
      '<button data-go="ai" class="' + (n === "ai" ? "on" : "") + '">VNXT</button>' +
      '<button data-act="role-office">Office</button></nav></div>';
  }
  function techJobList() {
    var mine = state.jobs.filter(function (j) { return j.techId === ui.techId; })
      .sort(function (a, b) { return (b.date + b.start).localeCompare(a.date + a.start); });
    return mine.slice(0, 12).map(function (j) {
      var c = customer(j.customerId);
      return '<div class="jobcard" data-go="jobs/' + j.id + '"><div class="between"><b>' + esc(c && c.name) + "</b>" + pill(j.status) + "</div><p class='muted'>" + esc(j.date + " " + j.start) + " · " + esc(j.issue) + "</p></div>";
    }).join("") || "<p>No jobs yet.</p>";
  }
  function techDay() {
    var mine = state.jobs.filter(function (j) { return j.date === TODAY && j.techId === ui.techId; })
      .sort(function (a, b) { return a.start.localeCompare(b.start); });
    return "<p class='muted'>" + TODAY + " · " + mine.length + " jobs</p>" + mine.map(function (j) {
      var c = customer(j.customerId);
      var l = loc(j.locationId);
      return '<div class="jobcard"><div class="between"><b>' + esc(j.start) + " · " + esc(c && c.name) + "</b>" + pill(j.status) + "</div>" +
        "<p>" + esc(j.issue) + "</p><p class='muted'>" + esc(addr(l)) + "</p>" +
        '<div class="row" style="margin-top:10px"><a class="btn bigbtn" href="#/jobs/' + j.id + '">Open job</a>' +
        '<a class="btn ghost bigbtn" target="_blank" rel="noopener" href="https://www.openstreetmap.org/directions?to=' + (l ? l.lat + "%2C" + l.lng : "") + '">Navigate</a></div></div>';
    }).join("") || "<p>No jobs assigned today.</p>";
  }
  function techJob(id) {
    var j = job(id);
    if (!j) return "<p>Job not found.</p>";
    var c = customer(j.customerId);
    var l = loc(j.locationId);
    var est = j.estimateId ? estimate(j.estimateId) : state.estimates.find(function (e) { return e.jobId === j.id; });
    return '<div class="jobcard"><b>' + esc(c && c.name) + "</b><p>" + esc(j.issue) + "</p><p class='muted'>" + esc(addr(l)) + "</p>" +
      '<div class="row" style="margin:10px 0">' +
      '<button class="btn bigbtn" data-act="status" data-id="' + j.id + '" data-status="enroute">En route</button>' +
      '<button class="btn bigbtn" data-act="status" data-id="' + j.id + '" data-status="onsite">Start job</button>' +
      '<button class="btn ok bigbtn" data-act="status" data-id="' + j.id + '" data-status="done">Finish</button></div>' +
      "<h2>Checklist</h2>" + j.checklist.map(function (ck, i) {
        return '<label class="check"><input type="checkbox" data-act="check" data-id="' + j.id + '" data-i="' + i + '"' + (ck.done ? " checked" : "") + "> " + esc(ck.label) + "</label>";
      }).join("") +
      "<h2>Notes</h2><textarea data-act='job-notes' data-id='" + j.id + "'>" + esc(j.notes) + "</textarea>" +
      (est ? '<p style="margin-top:10px"><a class="btn block bigbtn" href="#/present/' + est.id + '">Present options</a></p>' : '<p style="margin-top:10px"><a class="btn ghost block" href="#/estimates">Build options</a></p>') +
      (j.invoiceId ? '<p><a class="btn block bigbtn" href="#/invoices/' + j.invoiceId + '">Collect payment</a></p>' : '<p><button class="btn block bigbtn" data-act="invoice-job" data-id="' + j.id + '">Create invoice</button></p>') +
      "<h2>Signature</h2><canvas class='sig' id='sig' width='360' height='140'></canvas>" +
      '<button class="btn sm" data-act="save-sig" data-id="' + j.id + '">Save signature</button></div>';
  }

  /* ---------- AI parse ---------- */
  function runVnxt(text) {
    var t = (text || "").trim();
    if (!t) return toast("Say or type something for VNXT");
    var lower = t.toLowerCase();
    var found = state.customers.find(function (c) { return lower.indexOf(c.name.toLowerCase()) !== -1; });
    if (/follow ?up/.test(lower)) {
      var fu = { id: uid("f"), customerId: found ? found.id : state.customers[0].id, text: t, due: TODAY, done: false };
      state.followups.push(fu);
      state.activity.unshift({ at: TODAY + " now", text: "VNXT created follow-up: " + t });
      save(); render(); return toast("Follow-up saved");
    }
    if (/note/.test(lower)) {
      var j = state.jobs.find(function (x) { return x.date === TODAY && (x.techId === ui.techId || x.status === "onsite"); }) || state.jobs[0];
      j.notes = (j.notes ? j.notes + "\n" : "") + t;
      save(); render(); return toast("Note added to job");
    }
    if (/book|schedule|tune-up|no heat|not cooling/.test(lower)) {
      var c = found || state.customers[0];
      var l = locsFor(c.id)[0];
      var nj = {
        id: uid("j"), customerId: c.id, locationId: l.id, techId: "", date: /tomorrow/.test(lower) ? "2026-12-24" : TODAY,
        start: "09:00", duration: 75, type: /tune/.test(lower) ? "Maintenance" : "Repair", status: "scheduled",
        issue: t, notes: "Created by VNXT", checklist: [{ id: "ck1", label: "Confirm complaint with customer", done: false }, { id: "ck2", label: "Diagnose", done: false }],
        parts: [], timeLogs: [], photos: [], signature: "", estimateId: "", invoiceId: "", membershipVisit: /tune/.test(lower), source: "VNXT"
      };
      state.jobs.push(nj);
      state.activity.unshift({ at: TODAY + " now", text: "VNXT booked " + c.name });
      save(); render(); return toast("Job booked for " + c.name);
    }
    state.activity.unshift({ at: TODAY + " now", text: "VNXT heard: " + t });
    save(); render(); toast("VNXT saved that as an activity note");
  }

  function listen() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("Speech is not available here — type the request instead");
      return;
    }
    if (ui.listening && ui._rec) { ui._rec.stop(); ui.listening = false; render(); return; }
    var rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = function (ev) {
      ui.transcript = ev.results[0][0].transcript;
      ui.listening = false;
      runVnxt(ui.transcript);
    };
    rec.onerror = function () { ui.listening = false; toast("Could not hear that — type it instead"); render(); };
    rec.onend = function () { ui.listening = false; };
    ui._rec = rec;
    ui.listening = true;
    rec.start();
    render();
  }

  /* ---------- map / signature ---------- */
  function initMap() {
    var el = document.getElementById("map");
    if (!el || !window.L) return;
    if (ui.map) { ui.map.remove(); ui.map = null; }
    var map = L.map(el).setView([state.shop.lat, state.shop.lng], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(map);
    L.marker([state.shop.lat, state.shop.lng]).addTo(map).bindPopup("Noble Air shop");
    state.jobs.filter(function (j) { return j.date === ui.dispatchDate; }).forEach(function (j) {
      var l = loc(j.locationId);
      var c = customer(j.customerId);
      if (!l) return;
      L.marker([l.lat, l.lng]).addTo(map).bindPopup((c ? c.name : "") + "<br>" + j.issue);
    });
    ui.map = map;
    setTimeout(function () { map.invalidateSize(); }, 80);
  }

  function bindSig() {
    var canvas = document.getElementById("sig");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    ctx.strokeStyle = "#1f2d47";
    ctx.lineWidth = 2;
    var drawing = false;
    function pos(ev) {
      var r = canvas.getBoundingClientRect();
      var src = ev.touches ? ev.touches[0] : ev;
      return { x: (src.clientX - r.left) * (canvas.width / r.width), y: (src.clientY - r.top) * (canvas.height / r.height) };
    }
    function start(ev) { drawing = true; var p = pos(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); ev.preventDefault(); }
    function move(ev) { if (!drawing) return; var p = pos(ev); ctx.lineTo(p.x, p.y); ctx.stroke(); ui.sigDirty = true; ev.preventDefault(); }
    function end() { drawing = false; }
    canvas.onmousedown = start; canvas.onmousemove = move; canvas.onmouseup = end; canvas.onmouseleave = end;
    canvas.ontouchstart = start; canvas.ontouchmove = move; canvas.ontouchend = end;
    ui._sig = canvas;
  }

  /* ---------- events ---------- */
  function bindOffice() {
    var q = document.getElementById("q");
    if (q) q.oninput = function () { ui.q = q.value; if (ui.route.name === "customers" || ui.route.name === "jobs") render(); };
    var dd = document.getElementById("dispatch-date");
    if (dd) dd.onchange = function () { ui.dispatchDate = dd.value; render(); };
    var phone = document.getElementById("csr-phone");
    if (phone) phone.oninput = function () { ui.csrPhone = phone.value; ui.csrCustomerId = ""; render(); var p = document.getElementById("csr-phone"); if (p) { p.focus(); p.selectionStart = p.value.length; } };
    var notes = document.getElementById("cust-notes");
    if (notes) notes.onchange = function () { var c = customer(notes.dataset.id); if (c) { c.notes = notes.value; save(); toast("Notes saved"); } };
    bindCommon();
    bindDnD();
    var book = document.getElementById("book-form");
    if (book) book.onsubmit = function (ev) { ev.preventDefault(); submitBook(book); };
  }
  function bindTech() { bindCommon(); }
  function bindPresent() { bindCommon(); bindSig(); }

  function bindCommon() {
    document.getElementById("app").onclick = function (ev) {
      var goEl = ev.target.closest("[data-go]");
      if (goEl) { go(goEl.getAttribute("data-go")); return; }
      var csr = ev.target.closest("[data-csr]");
      if (csr) { ui.csrCustomerId = csr.getAttribute("data-csr"); render(); return; }
      var actEl = ev.target.closest("[data-act]");
      if (!actEl) return;
      handleAct(actEl.getAttribute("data-act"), actEl);
    };
    document.getElementById("app").onchange = function (ev) {
      var el = ev.target;
      if (el.dataset.act === "check") {
        var j = job(el.dataset.id);
        if (j) { j.checklist[Number(el.dataset.i)].done = el.checked; save(); }
      }
      if (el.dataset.act === "job-notes") {
        var jj = job(el.dataset.id);
        if (jj) { jj.notes = el.value; save(); }
      }
    };
  }

  function handleAct(act, el) {
    if (act === "menu") { document.getElementById("sidebar").classList.toggle("open"); return; }
    if (act === "reset") { resetDemo(); return; }
    if (act === "role-tech") { ui.role = "tech"; go("tech"); render(); return; }
    if (act === "role-office") { ui.role = "office"; go("dashboard"); render(); return; }
    if (act === "dispatch-board") { ui.dispatchView = "board"; render(); return; }
    if (act === "dispatch-map") { ui.dispatchView = "map"; render(); return; }
    if (act === "status") { var j = job(el.dataset.id); if (j) { j.status = el.dataset.status; save(); render(); toast(statusLabel(j.status)); } return; }
    if (act === "del-job") {
      var id = el.dataset.id;
      var prev = state.jobs.slice();
      state.jobs = state.jobs.filter(function (x) { return x.id !== id; });
      save(); go("jobs");
      snapshotUndo("Job removed", function () { state.jobs = prev; });
      return;
    }
    if (act === "del-customer") {
      var cid = el.dataset.id;
      var snap = JSON.parse(JSON.stringify(state));
      state.customers = state.customers.filter(function (c) { return c.id !== cid; });
      save(); go("customers");
      snapshotUndo("Customer removed", function () { state = snap; });
      return;
    }
    if (act === "add-part") {
      var jp = job(el.dataset.id);
      var pick = document.getElementById("part-pick");
      var pb = byId(state.pricebook, pick && pick.value);
      if (jp && pb) { jp.parts.push({ name: pb.name, qty: 1, price: pb.price }); save(); render(); }
      return;
    }
    if (act === "add-photo") {
      var jph = job(el.dataset.id);
      if (jph) { jph.photos.push({ id: uid("ph"), label: "Site photo" }); save(); render(); toast("Photo placeholder added"); }
      return;
    }
    if (act === "timer-start") { ui.timerJob = el.dataset.id; ui.timerStart = Date.now(); toast("Timer started"); return; }
    if (act === "timer-stop") {
      var jt = job(el.dataset.id);
      if (jt && ui.timerStart) {
        var mins = Math.max(1, Math.round((Date.now() - ui.timerStart) / 60000));
        jt.timeLogs.push({ mins: mins });
        ui.timerStart = 0; save(); render(); toast(mins + " min logged");
      }
      return;
    }
    if (act === "clear-sig") { if (ui._sig) { ui._sig.getContext("2d").clearRect(0, 0, ui._sig.width, ui._sig.height); ui.sigDirty = false; } return; }
    if (act === "save-sig") {
      var js = job(el.dataset.id);
      if (js && ui._sig) { js.signature = ui._sig.toDataURL(); save(); toast("Signature saved"); }
      return;
    }
    if (act === "new-estimate") {
      var c0 = state.customers[3];
      var ne = JSON.parse(JSON.stringify(state.estimates[0]));
      ne.id = uid("est"); ne.customerId = c0.id; ne.status = "open"; ne.selected = ""; ne.signature = ""; ne.title = "New options — " + c0.name;
      state.estimates.unshift(ne); save(); go("estimates/" + ne.id); return;
    }
    if (act === "recalc-est") {
      var e = estimate(el.dataset.id);
      var apr = Number(document.getElementById("est-apr").value);
      var mo = Number(document.getElementById("est-mo").value);
      if (e) {
        e.financingApr = apr; e.financingMonths = mo;
        ["good","better","best"].forEach(function (k) { e.options[k].monthly = window.NOBLE_PMT(e.options[k].price, apr, mo); });
        save(); render();
      }
      return;
    }
    if (act === "pick-tier") { var ee = estimate(el.dataset.id); if (ee) { ee.selected = el.dataset.tier; save(); render(); } return; }
    if (act === "approve-est") {
      var ea = estimate(el.dataset.id);
      if (!ea) return;
      if (!ea.selected) return toast("Choose Good, Better, or Best first");
      ea.status = "approved";
      ea.signature = ui._sig ? "Signed on tablet" : "Approved";
      if (ui._sig && ui.sigDirty) ea.signature = "e-signed";
      save(); toast("Estimate approved"); render();
      return;
    }
    if (act === "pay") {
      var inv = invoice(el.dataset.id);
      if (inv) { inv.status = "paid"; inv.method = el.dataset.method; save(); render(); toast("Marked paid"); }
      return;
    }
    if (act === "gen-visits") {
      var n = 0;
      state.memberships.forEach(function (m) {
        m.visits.forEach(function (v) {
          if (!v.done && !v.jobId) {
            var l = loc(m.locationId);
            var nj = {
              id: uid("j"), customerId: m.customerId, locationId: m.locationId, techId: "", date: TODAY, start: "13:00",
              duration: 75, type: "Maintenance", status: "scheduled", issue: "Comfort Club " + v.season.toLowerCase() + " tune-up",
              notes: "", checklist: [{ id: "ck1", label: "Comfort Club inspection", done: false }], parts: [], timeLogs: [], photos: [],
              signature: "", estimateId: "", invoiceId: "", membershipVisit: true, source: "Membership"
            };
            state.jobs.push(nj); v.jobId = nj.id; n++;
          }
        });
      });
      save(); render(); toast(n ? n + " tune-ups added to the board" : "All due visits already have jobs");
      return;
    }
    if (act === "renew-m") {
      var m = byId(state.memberships, el.dataset.id);
      if (m) { m.status = "active"; m.renew = "2027-12-23"; save(); render(); toast("Membership renewed"); }
      return;
    }
    if (act === "send-review") {
      var r = byId(state.reviews, el.dataset.id);
      if (r) { r.status = "sent"; save(); render(); toast("Review request sent"); }
      return;
    }
    if (act === "text-back") {
      var mc = byId(state.missedCalls, el.dataset.id);
      if (mc) { mc.texted = true; save(); render(); toast("Text-back sent"); }
      return;
    }
    if (act === "sim-missed") {
      state.missedCalls.unshift({ id: uid("mc"), phone: "(850) 555-0222", name: "Unknown caller", at: TODAY + " 12:04", texted: false, booked: false });
      save(); render(); toast("Missed call logged");
      return;
    }
    if (act === "listen") { listen(); return; }
    if (act === "run-ai") {
      var ta = document.getElementById("ai-text");
      runVnxt(ta ? ta.value : ui.transcript);
      return;
    }
    if (act === "rx-heat") {
      ui.aiLog.push({ from: "caller", text: "Our heat is out and we have a baby in the house." });
      ui.aiLog.push({ from: "ai", text: "I can book a no-heat priority visit. I have an opening this afternoon with Kalvin, or I can put you in the unassigned queue for the next available tech." });
      render(); return;
    }
    if (act === "rx-book") {
      ui.aiLog.push({ from: "ai", text: "Booked. You will get a text when the tech is en route. Noble Air, (850) 688-4466." });
      var c = customer("c17");
      state.jobs.push({
        id: uid("j"), customerId: "c17", locationId: "l19", techId: "t-kalvin", date: TODAY, start: "16:00", duration: 90,
        type: "Repair", status: "scheduled", issue: "No heat — VNXT receptionist", notes: "Booked by VNXT receptionist",
        checklist: [{ id: "ck1", label: "Confirm complaint", done: false }], parts: [], timeLogs: [], photos: [], signature: "",
        estimateId: "", invoiceId: "", membershipVisit: false, source: "VNXT"
      });
      save(); render(); toast("Receptionist booked Aisha Coleman");
      return;
    }
    if (act === "rx-reset") { ui.aiLog = state.receptionist.slice(); render(); return; }
    if (act === "invoice-job") {
      var ij = job(el.dataset.id);
      if (!ij) return;
      var invn = { id: uid("inv"), customerId: ij.customerId, jobId: ij.id, issued: TODAY, due: TODAY, status: "open", method: "", items: [{ name: ij.issue, qty: 1, price: 289 }], total: 289 };
      state.invoices.unshift(invn); ij.invoiceId = invn.id; save(); go("invoices/" + invn.id); toast("Invoice created");
      return;
    }
  }

  function submitBook(form) {
    var fd = new FormData(form);
    var name = String(fd.get("name") || "").trim();
    var phone = String(fd.get("phone") || "").trim();
    var c = ui.csrCustomerId ? customer(ui.csrCustomerId) : state.customers.find(function (x) { return x.phone === phone; });
    if (!c) {
      c = { id: uid("c"), name: name, phone: phone, email: "", source: "Phone", notes: "", member: false };
      state.customers.push(c);
      var lid = uid("l");
      state.locations.push({ id: lid, customerId: c.id, label: "Home", address: String(fd.get("address") || "Tallahassee"), city: "Tallahassee", zip: "32301", lat: 30.438, lng: -84.281 });
    }
    var locationId = fd.get("locationId") || (locsFor(c.id)[0] && locsFor(c.id)[0].id);
    var issue = String(fd.get("issue") || "Service call");
    var nj = {
      id: uid("j"), customerId: c.id, locationId: locationId, techId: String(fd.get("techId") || ""),
      date: String(fd.get("date") || TODAY), start: String(fd.get("start") || "09:00").slice(0, 5),
      duration: 75, type: /tune/i.test(issue) ? "Maintenance" : /consult|replace/i.test(issue) ? "Estimate" : "Repair",
      status: "scheduled", issue: issue, notes: "", checklist: [{ id: "ck1", label: "Confirm complaint with customer", done: false }],
      parts: [], timeLogs: [], photos: [], signature: "", estimateId: "", invoiceId: "", membershipVisit: /tune/i.test(issue), source: "Phone"
    };
    if (nj.start.length === 4) nj.start = "0" + nj.start;
    state.jobs.push(nj);
    state.activity.unshift({ at: TODAY + " now", text: "Booked " + c.name + " — " + issue });
    save();
    toast("Job booked");
    go("jobs/" + nj.id);
  }

  function bindDnD() {
    var dragId = null;
    document.querySelectorAll("[data-job]").forEach(function (el) {
      el.addEventListener("dragstart", function (ev) {
        dragId = el.getAttribute("data-job");
        ev.dataTransfer.setData("text/plain", dragId);
      });
    });
    document.querySelectorAll(".slot").forEach(function (slot) {
      slot.addEventListener("dragover", function (ev) { ev.preventDefault(); slot.classList.add("over"); });
      slot.addEventListener("dragleave", function () { slot.classList.remove("over"); });
      slot.addEventListener("drop", function (ev) {
        ev.preventDefault();
        slot.classList.remove("over");
        var id = ev.dataTransfer.getData("text/plain") || dragId;
        var j = job(id);
        if (!j) return;
        j.techId = slot.getAttribute("data-tech");
        j.start = slot.getAttribute("data-hour");
        j.date = ui.dispatchDate;
        if (j.status === "done") { /* keep */ }
        else j.status = "scheduled";
        save();
        render();
        toast("Assigned to " + (tech(j.techId) || {}).name);
      });
    });
  }

  window.addEventListener("hashchange", function () {
    if (ui.map) { ui.map.remove(); ui.map = null; }
    render();
  });

  if (!location.hash) location.hash = "#/dashboard";
  render();
})();
