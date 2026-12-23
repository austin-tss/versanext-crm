/* Seeded Tallahassee-area HVAC demo data for Noble Air Solutions.
   Sample people and prices for a sales demo. Not a live customer file. */
(function (root) {
  "use strict";

  var TODAY = "2026-12-23";

  function money(n) { return Math.round(n * 100) / 100; }

  var techs = [
    { id: "t-sam", name: "Sam", title: "Senior Technician", phone: "(850) 555-2101", color: "#045cb4", skills: ["Heat pumps", "BAS", "Diagnostics"] },
    { id: "t-kalvin", name: "Kalvin", title: "HVAC Technician", phone: "(850) 555-2102", color: "#c8102e", skills: ["Installs", "Ductwork", "Blueprint"] },
    { id: "t-jo", name: "Jo", title: "Install & Service", phone: "(850) 555-2103", color: "#1b7f4e", skills: ["Residential", "Commercial", "EPA Universal"] },
    { id: "t-marcus", name: "Marcus Hale", title: "Service Technician", phone: "(850) 555-2104", color: "#6d3fc4", skills: ["No-cool", "IAQ"] },
    { id: "t-priya", name: "Priya Shah", title: "Maintenance Lead", phone: "(850) 555-2105", color: "#c47b00", skills: ["Tune-ups", "Comfort Club"] }
  ];

  var pricebook = [
    { id: "pb1", cat: "Service", name: "Diagnostic / service call", price: 89, cost: 18, type: "task" },
    { id: "pb2", cat: "Service", name: "After-hours diagnostic", price: 149, cost: 28, type: "task" },
    { id: "pb3", cat: "Cooling", name: "AC not cooling — repair", price: 289, cost: 72, type: "task" },
    { id: "pb4", cat: "Heating", name: "Heat not working — repair", price: 289, cost: 72, type: "task" },
    { id: "pb5", cat: "Cooling", name: "Run capacitor replacement", price: 245, cost: 38, type: "task" },
    { id: "pb6", cat: "Cooling", name: "Contactor replacement", price: 265, cost: 42, type: "task" },
    { id: "pb7", cat: "Cooling", name: "Condenser fan motor", price: 485, cost: 160, type: "task" },
    { id: "pb8", cat: "Cooling", name: "Blower motor replacement", price: 620, cost: 210, type: "task" },
    { id: "pb9", cat: "Heating", name: "Heat strip replacement", price: 410, cost: 125, type: "task" },
    { id: "pb10", cat: "Heating", name: "Defrost board replacement", price: 455, cost: 148, type: "task" },
    { id: "pb11", cat: "IAQ", name: "Thermostat replacement", price: 285, cost: 95, type: "task" },
    { id: "pb12", cat: "IAQ", name: "Duct cleaning", price: 449, cost: 90, type: "task" },
    { id: "pb13", cat: "IAQ", name: "UV light install", price: 520, cost: 180, type: "task" },
    { id: "pb14", cat: "Maintenance", name: "Cooling tune-up", price: 129, cost: 22, type: "task" },
    { id: "pb15", cat: "Maintenance", name: "Heating tune-up", price: 129, cost: 22, type: "task" },
    { id: "pb16", cat: "Maintenance", name: "Comfort Club visit", price: 0, cost: 22, type: "task" },
    { id: "pb17", cat: "Install", name: "3-ton heat pump system", price: 9800, cost: 5200, type: "equipment" },
    { id: "pb18", cat: "Install", name: "4-ton heat pump system", price: 11800, cost: 6400, type: "equipment" },
    { id: "pb19", cat: "Install", name: "16 SEER2 3-ton condenser + coil", price: 8600, cost: 4700, type: "equipment" },
    { id: "pb20", cat: "Install", name: "18 SEER2 3-ton variable system", price: 12400, cost: 6900, type: "equipment" },
    { id: "pb21", cat: "Install", name: "20 SEER2 inverter heat pump", price: 14900, cost: 8200, type: "equipment" },
    { id: "pb22", cat: "Install", name: "Ductless mini-split 12k", price: 3400, cost: 1650, type: "equipment" },
    { id: "pb23", cat: "Install", name: "Duct replacement (avg home)", price: 4200, cost: 1800, type: "task" },
    { id: "pb24", cat: "Parts", name: "45/5 MFD dual capacitor", price: 48, cost: 14, type: "part" },
    { id: "pb25", cat: "Parts", name: "40A 2-pole contactor", price: 36, cost: 11, type: "part" },
    { id: "pb26", cat: "Parts", name: "16x25x1 MERV 11 filter", price: 28, cost: 8, type: "part" },
    { id: "pb27", cat: "Parts", name: "R-410A refrigerant (lb)", price: 85, cost: 22, type: "part" },
    { id: "pb28", cat: "Parts", name: "Condensate pump", price: 95, cost: 32, type: "part" },
    { id: "pb29", cat: "Membership", name: "Comfort Club monthly", price: 16, cost: 0, type: "membership" },
    { id: "pb30", cat: "IAQ", name: "Surge protector", price: 189, cost: 54, type: "part" }
  ];

  var customers = [
    { id: "c1", name: "Elena Brooks", phone: "(850) 555-0148", email: "elena.brooks@example.com", source: "Google", notes: "Two dogs. Gate code 4412. Prefers morning windows.", member: true },
    { id: "c2", name: "Marcus Webb", phone: "(850) 555-0162", email: "marcus.webb@example.com", source: "Referral", notes: "Rental on Tennessee St plus primary on Mahan.", member: false },
    { id: "c3", name: "Priya Raman", phone: "(850) 555-0177", email: "priya.raman@example.com", source: "Nextdoor", notes: "Works from home. Call before arrival.", member: true },
    { id: "c4", name: "James Okonkwo", phone: "(850) 555-0194", email: "james.okonkwo@example.com", source: "Google", notes: "Heat pump 2014. Quoted replacement last spring.", member: false },
    { id: "c5", name: "Hannah Cole", phone: "(850) 555-0118", email: "hannah.cole@example.com", source: "Comfort Club", notes: "Member since 2023. Autopay on file.", member: true },
    { id: "c6", name: "Luis Ortega", phone: "(850) 555-0133", email: "luis.ortega@example.com", source: "Yard sign", notes: "Spanish preferred. Wife Maria handles scheduling.", member: false },
    { id: "c7", name: "Dana Whitfield", phone: "(850) 555-0186", email: "dana.whitfield@example.com", source: "Facebook", notes: "New construction 2022. Builder warranty expired.", member: true },
    { id: "c8", name: "Andre Mitchell", phone: "(850) 555-0125", email: "andre.mitchell@example.com", source: "Google", notes: "No-cool emergency last July. Capacitor replaced.", member: false },
    { id: "c9", name: "Sofia Alvarez", phone: "(850) 555-0190", email: "sofia.alvarez@example.com", source: "Referral", notes: "Elderly parent lives with her. Priority if no heat.", member: true },
    { id: "c10", name: "Chris Nguyen", phone: "(850) 555-0104", email: "chris.nguyen@example.com", source: "Website", notes: "Mini-split in garage workshop.", member: false },
    { id: "c11", name: "Rebecca Lang", phone: "(850) 555-0155", email: "rebecca.lang@example.com", source: "Google", notes: "HOA requires notice for condenser swap.", member: true },
    { id: "c12", name: "Owen Patel", phone: "(850) 555-0168", email: "owen.patel@example.com", source: "Repeat", notes: "Landlord. Three properties.", member: false },
    { id: "c13", name: "Keisha Grant", phone: "(850) 555-0171", email: "keisha.grant@example.com", source: "Nextdoor", notes: "Allergies. Asked about UV and filtration.", member: true },
    { id: "c14", name: "Tom Bradley", phone: "(850) 555-0182", email: "tom.bradley@example.com", source: "Radio", notes: "Pays by check. Slow to approve estimates.", member: false },
    { id: "c15", name: "Nina Vasquez", phone: "(850) 555-0139", email: "nina.vasquez@example.com", source: "Google", notes: "Commercial suite on Capital Circle.", member: false },
    { id: "c16", name: "Will Harper", phone: "(850) 555-0144", email: "will.harper@example.com", source: "Referral", notes: "FSU staff. Evenings only during semester.", member: true },
    { id: "c17", name: "Aisha Coleman", phone: "(850) 555-0198", email: "aisha.coleman@example.com", source: "Website", notes: "Just moved from Atlanta. System unknown.", member: false },
    { id: "c18", name: "Greg Simmons", phone: "(850) 555-0111", email: "greg.simmons@example.com", source: "Google", notes: "Lake house in Crawfordville.", member: true },
    { id: "c19", name: "Molly Chen", phone: "(850) 555-0129", email: "molly.chen@example.com", source: "Comfort Club", notes: "Due for heating tune-up this month.", member: true },
    { id: "c20", name: "Derek Shaw", phone: "(850) 555-0150", email: "derek.shaw@example.com", source: "Missed call", notes: "Called twice last night. Heat not working.", member: false },
    { id: "c21", name: "Paula Jennings", phone: "(850) 555-0160", email: "paula.jennings@example.com", source: "Facebook", notes: "Wants financing options on replacement.", member: false },
    { id: "c22", name: "Ibrahim Diallo", phone: "(850) 555-0174", email: "ibrahim.diallo@example.com", source: "Google", notes: "Quincy property. Longer drive.", member: true }
  ];

  var locations = [
    { id: "l1", customerId: "c1", label: "Home", address: "4128 Kerry Forest Pkwy", city: "Tallahassee", zip: "32309", lat: 30.548, lng: -84.248 },
    { id: "l2", customerId: "c2", label: "Home", address: "2710 Mahan Dr", city: "Tallahassee", zip: "32308", lat: 30.455, lng: -84.232 },
    { id: "l3", customerId: "c2", label: "Rental", address: "918 W Tennessee St", city: "Tallahassee", zip: "32304", lat: 30.443, lng: -84.301 },
    { id: "l4", customerId: "c3", label: "Home", address: "1640 N Monroe St", city: "Tallahassee", zip: "32303", lat: 30.462, lng: -84.291 },
    { id: "l5", customerId: "c4", label: "Home", address: "3301 Thomasville Rd", city: "Tallahassee", zip: "32309", lat: 30.491, lng: -84.255 },
    { id: "l6", customerId: "c5", label: "Home", address: "2204 Killarney Way", city: "Tallahassee", zip: "32309", lat: 30.512, lng: -84.241 },
    { id: "l7", customerId: "c6", label: "Home", address: "805 W Tharpe St", city: "Tallahassee", zip: "32303", lat: 30.468, lng: -84.305 },
    { id: "l8", customerId: "c7", label: "Home", address: "5410 Bradfordville Rd", city: "Tallahassee", zip: "32309", lat: 30.561, lng: -84.221 },
    { id: "l9", customerId: "c8", label: "Home", address: "1422 E Park Ave", city: "Tallahassee", zip: "32301", lat: 30.432, lng: -84.268 },
    { id: "l10", customerId: "c9", label: "Home", address: "3906 Apalachee Pkwy", city: "Tallahassee", zip: "32311", lat: 30.421, lng: -84.221 },
    { id: "l11", customerId: "c10", label: "Home", address: "711 Lake Ella Dr", city: "Tallahassee", zip: "32303", lat: 30.456, lng: -84.284 },
    { id: "l12", customerId: "c11", label: "Home", address: "1880 Miccosukee Rd", city: "Tallahassee", zip: "32308", lat: 30.468, lng: -84.248 },
    { id: "l13", customerId: "c12", label: "Rental A", address: "2400 W Pensacola St", city: "Tallahassee", zip: "32304", lat: 30.438, lng: -84.321 },
    { id: "l14", customerId: "c12", label: "Rental B", address: "115 S Copeland St", city: "Tallahassee", zip: "32304", lat: 30.441, lng: -84.296 },
    { id: "l15", customerId: "c13", label: "Home", address: "3021 Shamrock St", city: "Tallahassee", zip: "32309", lat: 30.501, lng: -84.268 },
    { id: "l16", customerId: "c14", label: "Home", address: "7600 Centerville Rd", city: "Tallahassee", zip: "32309", lat: 30.538, lng: -84.198 },
    { id: "l17", customerId: "c15", label: "Office", address: "2100 Capital Cir NE", city: "Tallahassee", zip: "32308", lat: 30.478, lng: -84.228 },
    { id: "l18", customerId: "c16", label: "Home", address: "509 E Call St", city: "Tallahassee", zip: "32301", lat: 30.441, lng: -84.276 },
    { id: "l19", customerId: "c17", label: "Home", address: "1012 E Lafayette St", city: "Tallahassee", zip: "32301", lat: 30.434, lng: -84.271 },
    { id: "l20", customerId: "c18", label: "Lake house", address: "88 Shadeville Rd", city: "Crawfordville", zip: "32327", lat: 30.198, lng: -84.375 },
    { id: "l21", customerId: "c19", label: "Home", address: "4500 Betton Rd", city: "Tallahassee", zip: "32303", lat: 30.478, lng: -84.278 },
    { id: "l22", customerId: "c20", label: "Home", address: "1330 Circle Dr", city: "Tallahassee", zip: "32301", lat: 30.429, lng: -84.262 },
    { id: "l23", customerId: "c21", label: "Home", address: "6200 N Meridian Rd", city: "Tallahassee", zip: "32312", lat: 30.528, lng: -84.238 },
    { id: "l24", customerId: "c22", label: "Home", address: "214 E King St", city: "Quincy", zip: "32351", lat: 30.587, lng: -84.583 }
  ];

  var equipment = [
    { id: "e1", locationId: "l1", type: "Heat pump", make: "Trane", model: "XR15", serial: "TRN-15-88421", year: 2018, warranty: "2028-06-01", tons: 3 },
    { id: "e2", locationId: "l2", type: "Split AC", make: "Goodman", model: "GSX14", serial: "GD-14-22019", year: 2015, warranty: "Expired", tons: 3.5 },
    { id: "e3", locationId: "l3", type: "Package unit", make: "Rheem", model: "RQNM", serial: "RH-PK-11002", year: 2012, warranty: "Expired", tons: 2.5 },
    { id: "e4", locationId: "l4", type: "Heat pump", make: "Carrier", model: "Infinity 19", serial: "CR-19-44110", year: 2020, warranty: "2030-04-12", tons: 3 },
    { id: "e5", locationId: "l5", type: "Heat pump", make: "Goodman", model: "GSZ14", serial: "GD-14-00981", year: 2014, warranty: "Expired", tons: 4 },
    { id: "e6", locationId: "l6", type: "Heat pump", make: "Lennox", model: "XP21", serial: "LX-21-77331", year: 2021, warranty: "2031-03-18", tons: 3 },
    { id: "e7", locationId: "l7", type: "Split AC", make: "Ruud", model: "RA14", serial: "RD-14-55201", year: 2016, warranty: "2026-08-01", tons: 3 },
    { id: "e8", locationId: "l8", type: "Heat pump", make: "Trane", model: "XV18", serial: "TRN-18-12009", year: 2022, warranty: "2032-11-02", tons: 4 },
    { id: "e9", locationId: "l9", type: "Split AC", make: "Carrier", model: "24ABC6", serial: "CR-24-33018", year: 2017, warranty: "2027-05-20", tons: 2.5 },
    { id: "e10", locationId: "l10", type: "Heat pump", make: "Rheem", model: "RP16", serial: "RH-16-90881", year: 2019, warranty: "2029-01-15", tons: 3 },
    { id: "e11", locationId: "l11", type: "Mini-split", make: "Mitsubishi", model: "MSZ-GL12", serial: "MI-GL-44190", year: 2021, warranty: "2031-09-09", tons: 1 },
    { id: "e12", locationId: "l12", type: "Heat pump", make: "Lennox", model: "XP16", serial: "LX-16-22108", year: 2018, warranty: "2028-07-22", tons: 3.5 },
    { id: "e13", locationId: "l13", type: "Split AC", make: "Goodman", model: "GSX13", serial: "GD-13-10044", year: 2011, warranty: "Expired", tons: 2 },
    { id: "e14", locationId: "l15", type: "Heat pump", make: "Carrier", model: "25VNA0", serial: "CR-25-66120", year: 2023, warranty: "2033-02-14", tons: 3 },
    { id: "e15", locationId: "l16", type: "Heat pump", make: "Trane", model: "XR14", serial: "TRN-14-01992", year: 2013, warranty: "Expired", tons: 4 },
    { id: "e16", locationId: "l17", type: "RTU", make: "Carrier", model: "48TC", serial: "CR-RTU-8001", year: 2016, warranty: "2026-12-31", tons: 7.5 },
    { id: "e17", locationId: "l18", type: "Heat pump", make: "Rheem", model: "RP15", serial: "RH-15-44102", year: 2019, warranty: "2029-10-01", tons: 2.5 },
    { id: "e18", locationId: "l20", type: "Heat pump", make: "Goodman", model: "GSZC18", serial: "GD-18-77220", year: 2020, warranty: "2030-05-05", tons: 3 },
    { id: "e19", locationId: "l21", type: "Heat pump", make: "Lennox", model: "XP14", serial: "LX-14-33001", year: 2017, warranty: "2027-04-04", tons: 3 },
    { id: "e20", locationId: "l22", type: "Split AC", make: "Ruud", model: "RA13", serial: "RD-13-00912", year: 2010, warranty: "Expired", tons: 3 },
    { id: "e21", locationId: "l23", type: "Heat pump", make: "Trane", model: "XR13", serial: "TRN-13-55110", year: 2012, warranty: "Expired", tons: 3.5 },
    { id: "e22", locationId: "l24", type: "Heat pump", make: "Carrier", model: "25HCB6", serial: "CR-25-11880", year: 2018, warranty: "2028-09-19", tons: 3 }
  ];

  function job(id, customerId, locationId, techId, date, start, dur, type, status, issue, extra) {
    extra = extra || {};
    return {
      id: id,
      customerId: customerId,
      locationId: locationId,
      techId: techId,
      date: date,
      start: start,
      duration: dur,
      type: type,
      status: status,
      issue: issue,
      notes: extra.notes || "",
      checklist: extra.checklist || defaultChecklist(type),
      parts: extra.parts || [],
      timeLogs: extra.timeLogs || [],
      photos: extra.photos || [{ id: "ph-" + id, label: "Equipment nameplate" }],
      signature: extra.signature || "",
      estimateId: extra.estimateId || "",
      invoiceId: extra.invoiceId || "",
      membershipVisit: !!extra.membershipVisit,
      source: extra.source || "Phone"
    };
  }

  function defaultChecklist(type) {
    if (type === "Maintenance") {
      return [
        { id: "ck1", label: "Check thermostat and filters", done: false },
        { id: "ck2", label: "Measure temperature split", done: false },
        { id: "ck3", label: "Inspect electrical and capacitors", done: false },
        { id: "ck4", label: "Clear condensate and flush drain", done: false },
        { id: "ck5", label: "Rinse outdoor coil", done: false }
      ];
    }
    if (type === "Install") {
      return [
        { id: "ck1", label: "Confirm equipment match and pad", done: false },
        { id: "ck2", label: "Recover refrigerant if replacing", done: false },
        { id: "ck3", label: "Set indoor and outdoor units", done: false },
        { id: "ck4", label: "Pressure test, evacuate, charge", done: false },
        { id: "ck5", label: "Commission and walkthrough", done: false }
      ];
    }
    return [
      { id: "ck1", label: "Confirm complaint with customer", done: false },
      { id: "ck2", label: "Inspect electrical and safeties", done: false },
      { id: "ck3", label: "Diagnose failed component", done: false },
      { id: "ck4", label: "Repair or present options", done: false },
      { id: "ck5", label: "Verify operation and cleanup", done: false }
    ];
  }

  var jobs = [
    job("j1", "c20", "l22", "t-sam", TODAY, "08:00", 90, "Repair", "onsite", "No heat — cold snap overnight", { notes: "Elderly occupant. Priority.", source: "Phone" }),
    job("j2", "c1", "l1", "t-priya", TODAY, "08:30", 75, "Maintenance", "enroute", "Comfort Club heating tune-up", { membershipVisit: true, source: "Membership" }),
    job("j3", "c8", "l9", "t-kalvin", TODAY, "09:00", 90, "Repair", "scheduled", "Weak airflow upstairs", { source: "Google" }),
    job("j4", "c4", "l5", "t-jo", TODAY, "09:30", 120, "Estimate", "scheduled", "Replacement consult — 2014 heat pump", { estimateId: "est1", source: "Repeat" }),
    job("j5", "c5", "l6", "t-marcus", TODAY, "10:00", 60, "Repair", "scheduled", "Thermostat blank after power flicker", { source: "Phone" }),
    job("j6", "c15", "l17", "t-sam", TODAY, "11:00", 90, "Repair", "scheduled", "RTU not heating suite 2100", { source: "Phone" }),
    job("j7", "c19", "l21", "", TODAY, "13:00", 75, "Maintenance", "scheduled", "Comfort Club heating tune-up — unassigned", { membershipVisit: true, source: "Membership" }),
    job("j8", "c21", "l23", "", TODAY, "14:00", 90, "Estimate", "scheduled", "System replacement options", { estimateId: "est2", source: "Facebook" }),
    job("j9", "c10", "l11", "t-jo", TODAY, "13:30", 60, "Repair", "scheduled", "Mini-split leaking in garage", { source: "Website" }),
    job("j10", "c9", "l10", "t-priya", TODAY, "14:30", 75, "Maintenance", "scheduled", "Comfort Club heating visit", { membershipVisit: true }),
    job("j11", "c3", "l4", "t-kalvin", TODAY, "15:00", 60, "Repair", "scheduled", "Musty smell on heat", { source: "Nextdoor" }),
    job("j12", "c18", "l20", "t-marcus", TODAY, "15:30", 90, "Repair", "scheduled", "Crawfordville — heat pump icing", { source: "Phone" }),
    job("j26", "c16", "l18", "t-sam", TODAY, "07:00", 60, "Repair", "done", "Early no-heat — thermostat batteries", { invoiceId: "inv15", source: "Phone" }),
    job("j13", "c6", "l7", "t-sam", "2026-12-22", "09:00", 80, "Repair", "done", "Blower noisy on heat", { invoiceId: "inv1", notes: "Replaced blower wheel set screw." }),
    job("j14", "c11", "l12", "t-jo", "2026-12-22", "11:00", 150, "Install", "done", "Thermostat and surge protector", { invoiceId: "inv2" }),
    job("j15", "c7", "l8", "t-priya", "2026-12-22", "08:30", 70, "Maintenance", "done", "Comfort Club heating tune-up", { membershipVisit: true, invoiceId: "inv3" }),
    job("j16", "c14", "l16", "t-kalvin", "2026-12-21", "10:00", 100, "Repair", "done", "No heat — failed heat strips", { invoiceId: "inv4" }),
    job("j17", "c2", "l3", "t-marcus", "2026-12-20", "13:00", 90, "Repair", "done", "Rental no-heat call", { invoiceId: "inv5" }),
    job("j18", "c13", "l15", "t-priya", "2026-12-19", "09:00", 70, "Maintenance", "done", "Comfort Club visit + IAQ consult", { membershipVisit: true, invoiceId: "inv6" }),
    job("j19", "c16", "l18", "t-sam", "2026-12-18", "16:00", 60, "Repair", "done", "After-hours no heat", { invoiceId: "inv7" }),
    job("j20", "c22", "l24", "t-jo", "2026-12-17", "10:30", 90, "Repair", "done", "Quincy — defrost issue", { invoiceId: "inv8" }),
    job("j21", "c12", "l13", "t-kalvin", "2026-12-16", "08:00", 80, "Repair", "done", "Rental A — capacitor", { invoiceId: "inv9" }),
    job("j22", "c17", "l19", "", "2026-12-24", "09:00", 90, "Repair", "scheduled", "Unknown system, no heat", { source: "Website" }),
    job("j23", "c12", "l14", "t-marcus", "2026-12-24", "11:00", 60, "Repair", "scheduled", "Rental B thermostat", { source: "Phone" }),
    job("j24", "c1", "l1", "t-sam", "2026-06-12", "09:00", 70, "Maintenance", "done", "Comfort Club cooling tune-up", { membershipVisit: true }),
    job("j25", "c5", "l6", "t-priya", "2026-06-04", "10:00", 70, "Maintenance", "done", "Comfort Club cooling tune-up", { membershipVisit: true })
  ];

  jobs.forEach(function (j) {
    if (j.status === "done") j.checklist.forEach(function (c) { c.done = true; });
    if (j.status === "onsite") { j.checklist[0].done = true; j.checklist[1].done = true; }
  });

  var estimates = [
    {
      id: "est1", customerId: "c4", jobId: "j4", status: "open", created: TODAY,
      title: "Heat pump replacement — Thomasville Rd",
      selected: "",
      signature: "",
      financingApr: 9.99, financingMonths: 60,
      options: {
        good: { name: "Good", price: 8600, monthly: 0, items: ["16 SEER2 3-ton condenser + coil", "Standard 10-year parts", "Haul-away", "1-year labor"] },
        better: { name: "Better", price: 11800, monthly: 0, items: ["4-ton heat pump system", "Matched air handler", "10-year parts and labor", "Surge protector", "Comfort Club first year"] },
        best: { name: "Best", price: 14900, monthly: 0, items: ["20 SEER2 inverter heat pump", "Variable air handler", "10-year parts and labor", "UV light + MERV 13", "Smart thermostat", "Comfort Club first year"] }
      }
    },
    {
      id: "est2", customerId: "c21", jobId: "j8", status: "open", created: TODAY,
      title: "Replacement options — Meridian Rd",
      selected: "",
      signature: "",
      financingApr: 0, financingMonths: 18,
      options: {
        good: { name: "Good", price: 9800, monthly: 0, items: ["3-ton heat pump system", "Standard install", "10-year parts"] },
        better: { name: "Better", price: 12400, monthly: 0, items: ["18 SEER2 variable system", "Duct sealing", "10-year parts and labor"] },
        best: { name: "Best", price: 14900, monthly: 0, items: ["20 SEER2 inverter", "Duct repair allowance", "IAQ package", "10-year parts and labor"] }
      }
    },
    {
      id: "est3", customerId: "c14", jobId: "", status: "open", created: "2026-12-18",
      title: "Aging 2013 heat pump — Centerville",
      selected: "",
      signature: "",
      financingApr: 9.99, financingMonths: 60,
      options: {
        good: { name: "Good", price: 9800, monthly: 0, items: ["3-ton heat pump", "Basic install"] },
        better: { name: "Better", price: 11800, monthly: 0, items: ["4-ton heat pump", "Surge + thermostat"] },
        best: { name: "Best", price: 14900, monthly: 0, items: ["Inverter heat pump", "IAQ", "Comfort Club"] }
      }
    },
    {
      id: "est4", customerId: "c2", jobId: "", status: "approved", created: "2026-12-10",
      title: "Rental package unit — Tennessee St",
      selected: "better",
      signature: "Marcus Webb",
      financingApr: 9.99, financingMonths: 36,
      options: {
        good: { name: "Good", price: 6200, monthly: 0, items: ["Repair compressor attempt"] },
        better: { name: "Better", price: 7400, monthly: 0, items: ["Replace 2.5-ton package unit"] },
        best: { name: "Best", price: 8900, monthly: 0, items: ["Package heat pump + curb adapter"] }
      }
    }
  ];

  function pmt(principal, apr, months) {
    if (!months) return 0;
    if (!apr) return money(principal / months);
    var r = apr / 100 / 12;
    return money(principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
  }
  estimates.forEach(function (e) {
    ["good", "better", "best"].forEach(function (k) {
      e.options[k].monthly = pmt(e.options[k].price, e.financingApr, e.financingMonths);
    });
  });

  var invoices = [
    { id: "inv1", customerId: "c6", jobId: "j13", issued: "2026-12-22", due: "2026-12-29", status: "open", method: "", items: [{ name: "Heat not working — repair", qty: 1, price: 289 }, { name: "Diagnostic / service call", qty: 1, price: 89 }] },
    { id: "inv2", customerId: "c11", jobId: "j14", issued: "2026-12-22", due: "2026-12-22", status: "paid", method: "card", items: [{ name: "Thermostat replacement", qty: 1, price: 285 }, { name: "Surge protector", qty: 1, price: 189 }] },
    { id: "inv3", customerId: "c7", jobId: "j15", issued: "2026-12-22", due: "2026-12-22", status: "paid", method: "card", items: [{ name: "Comfort Club visit", qty: 1, price: 0 }] },
    { id: "inv4", customerId: "c14", jobId: "j16", issued: "2026-12-21", due: "2026-12-28", status: "open", method: "", items: [{ name: "Heat strip replacement", qty: 1, price: 410 }, { name: "Diagnostic / service call", qty: 1, price: 89 }] },
    { id: "inv5", customerId: "c2", jobId: "j17", issued: "2026-12-20", due: "2026-12-27", status: "open", method: "", items: [{ name: "Heat not working — repair", qty: 1, price: 289 }] },
    { id: "inv6", customerId: "c13", jobId: "j18", issued: "2026-12-19", due: "2026-12-19", status: "paid", method: "card", items: [{ name: "Comfort Club visit", qty: 1, price: 0 }, { name: "UV light install", qty: 1, price: 442 }] },
    { id: "inv7", customerId: "c16", jobId: "j19", issued: "2026-12-18", due: "2026-12-18", status: "paid", method: "card", items: [{ name: "After-hours diagnostic", qty: 1, price: 0 }, { name: "Heat not working — repair", qty: 1, price: 245.65 }] },
    { id: "inv8", customerId: "c22", jobId: "j20", issued: "2026-12-17", due: "2026-12-17", status: "paid", method: "check", items: [{ name: "Defrost board replacement", qty: 1, price: 386.75 }] },
    { id: "inv9", customerId: "c12", jobId: "j21", issued: "2026-12-16", due: "2027-01-15", status: "open", method: "", items: [{ name: "Run capacitor replacement", qty: 1, price: 245 }] },
    { id: "inv10", customerId: "c4", jobId: "", issued: "2026-11-12", due: "2026-11-26", status: "open", method: "", items: [{ name: "AC not cooling — repair", qty: 1, price: 289 }] },
    { id: "inv11", customerId: "c8", jobId: "", issued: "2026-10-30", due: "2026-11-13", status: "open", method: "", items: [{ name: "Duct cleaning", qty: 1, price: 449 }] },
    { id: "inv12", customerId: "c10", jobId: "", issued: "2026-12-02", due: "2026-12-09", status: "open", method: "", items: [{ name: "Mini-split service", qty: 1, price: 189 }] },
    { id: "inv13", customerId: "c18", jobId: "", issued: "2026-12-08", due: "2026-12-08", status: "paid", method: "financing", items: [{ name: "Blower motor replacement", qty: 1, price: 620 }] },
    { id: "inv14", customerId: "c3", jobId: "", issued: "2026-12-11", due: "2026-12-11", status: "paid", method: "card", items: [{ name: "Heating tune-up", qty: 1, price: 0 }] },
    { id: "inv15", customerId: "c16", jobId: "j26", issued: "2026-12-23", due: "2026-12-23", status: "paid", method: "card", items: [{ name: "Diagnostic / service call", qty: 1, price: 89 }, { name: "Thermostat replacement", qty: 1, price: 285 }] },
    { id: "inv16", customerId: "c20", jobId: "j1", issued: "2026-12-23", due: "2026-12-30", status: "open", method: "", items: [{ name: "After-hours diagnostic", qty: 1, price: 149 }] }
  ];

  invoices.forEach(function (inv) {
    inv.total = money(inv.items.reduce(function (s, it) { return s + it.qty * it.price; }, 0));
  });

  var memberships = [
    { id: "m1", customerId: "c1", locationId: "l1", plan: "Comfort Club", price: 16, start: "2024-03-01", renew: "2027-03-01", status: "active", visits: [{ season: "Cooling", due: "2026-04-15", jobId: "j24", done: true }, { season: "Heating", due: "2026-10-20", jobId: "j2", done: false }] },
    { id: "m2", customerId: "c3", locationId: "l4", plan: "Comfort Club", price: 16, start: "2025-01-12", renew: "2027-01-12", status: "active", visits: [{ season: "Cooling", due: "2026-05-02", jobId: "", done: true }, { season: "Heating", due: "2026-11-08", jobId: "", done: true }] },
    { id: "m3", customerId: "c5", locationId: "l6", plan: "Comfort Club", price: 16, start: "2023-06-01", renew: "2027-06-01", status: "active", visits: [{ season: "Cooling", due: "2026-04-04", jobId: "j25", done: true }, { season: "Heating", due: "2026-10-15", jobId: "", done: true }] },
    { id: "m4", customerId: "c7", locationId: "l8", plan: "Comfort Club", price: 16, start: "2024-09-18", renew: "2027-09-18", status: "active", visits: [{ season: "Cooling", due: "2026-05-20", jobId: "", done: true }, { season: "Heating", due: "2026-12-22", jobId: "j15", done: true }] },
    { id: "m5", customerId: "c9", locationId: "l10", plan: "Comfort Club", price: 16, start: "2025-08-01", renew: "2026-08-01", status: "renewal", visits: [{ season: "Cooling", due: "2026-04-28", jobId: "", done: true }, { season: "Heating", due: "2026-12-23", jobId: "j10", done: false }] },
    { id: "m6", customerId: "c11", locationId: "l12", plan: "Comfort Club", price: 16, start: "2024-11-11", renew: "2026-11-11", status: "renewal", visits: [{ season: "Cooling", due: "2026-05-11", jobId: "", done: true }, { season: "Heating", due: "2026-11-01", jobId: "", done: true }] },
    { id: "m7", customerId: "c13", locationId: "l15", plan: "Comfort Club", price: 16, start: "2025-02-02", renew: "2027-02-02", status: "active", visits: [{ season: "Cooling", due: "2026-04-19", jobId: "", done: true }, { season: "Heating", due: "2026-12-19", jobId: "j18", done: true }] },
    { id: "m8", customerId: "c16", locationId: "l18", plan: "Comfort Club", price: 16, start: "2024-07-07", renew: "2027-07-07", status: "active", visits: [{ season: "Cooling", due: "2026-05-07", jobId: "", done: true }, { season: "Heating", due: "2026-10-30", jobId: "", done: true }] },
    { id: "m9", customerId: "c18", locationId: "l20", plan: "Comfort Club", price: 16, start: "2025-04-04", renew: "2027-04-04", status: "active", visits: [{ season: "Cooling", due: "2026-04-22", jobId: "", done: true }, { season: "Heating", due: "2026-11-18", jobId: "", done: true }] },
    { id: "m10", customerId: "c19", locationId: "l21", plan: "Comfort Club", price: 16, start: "2023-12-01", renew: "2026-12-01", status: "lapsed", visits: [{ season: "Cooling", due: "2026-04-10", jobId: "", done: true }, { season: "Heating", due: "2026-12-23", jobId: "j7", done: false }] },
    { id: "m11", customerId: "c22", locationId: "l24", plan: "Comfort Club", price: 16, start: "2025-09-09", renew: "2026-09-09", status: "renewal", visits: [{ season: "Cooling", due: "2026-05-15", jobId: "", done: true }, { season: "Heating", due: "2026-11-12", jobId: "", done: true }] },
    { id: "m12", customerId: "c2", locationId: "l2", plan: "Comfort Club", price: 16, start: "2026-12-01", renew: "2027-12-01", status: "active", visits: [{ season: "Heating", due: "2027-01-10", jobId: "", done: false }] }
  ];

  var campaigns = [
    { id: "mk1", name: "Fall heating tune-up", channel: "SMS + email", sent: 186, booked: 41, revenue: 6120, cost: 220 },
    { id: "mk2", name: "Comfort Club renewal", channel: "Email", sent: 48, booked: 19, revenue: 3648, cost: 40 },
    { id: "mk3", name: "Google Local Services", channel: "Google", sent: 0, booked: 27, revenue: 14880, cost: 1860 },
    { id: "mk4", name: "Nextdoor neighborhood", channel: "Nextdoor", sent: 0, booked: 8, revenue: 2940, cost: 310 }
  ];

  var reviews = [
    { id: "rv1", customerId: "c11", jobId: "j14", status: "sent", stars: 0 },
    { id: "rv2", customerId: "c7", jobId: "j15", status: "received", stars: 5 },
    { id: "rv3", customerId: "c16", jobId: "j19", status: "received", stars: 5 },
    { id: "rv4", customerId: "c6", jobId: "j13", status: "queued", stars: 0 }
  ];

  var missedCalls = [
    { id: "mc1", phone: "(850) 555-0150", name: "Derek Shaw", at: "2026-12-22 21:14", texted: true, booked: true },
    { id: "mc2", phone: "(850) 555-0201", name: "Unknown caller", at: "2026-12-23 07:02", texted: true, booked: false },
    { id: "mc3", phone: "(850) 555-0174", name: "Ibrahim Diallo", at: "2026-12-21 18:40", texted: true, booked: false }
  ];

  var leads = [
    { source: "Google", leads: 64, jobs: 27, revenue: 41200 },
    { source: "Referral", leads: 22, jobs: 16, revenue: 28600 },
    { source: "Comfort Club", leads: 18, jobs: 18, revenue: 4200 },
    { source: "Facebook", leads: 19, jobs: 7, revenue: 9100 },
    { source: "Nextdoor", leads: 14, jobs: 8, revenue: 6400 },
    { source: "Website", leads: 11, jobs: 5, revenue: 3800 },
    { source: "Missed call", leads: 9, jobs: 4, revenue: 2100 }
  ];

  var activity = [
    { at: "2026-12-23 07:40", text: "Sam arrived at Derek Shaw — no heat." },
    { at: "2026-12-23 07:12", text: "Priya marked en route to Elena Brooks tune-up." },
    { at: "2026-12-22 16:05", text: "Invoice INV-2 paid by card — Rebecca Lang." },
    { at: "2026-12-22 14:20", text: "Jaiden booked replacement consult for James Okonkwo." }
  ];

  var receptionist = [
    { from: "ai", text: "Noble Air Solutions, this is VNXT. How can I help you stay comfortable?" },
    { from: "caller", text: "My heat is out on Circle Drive." },
    { from: "ai", text: "I found Derek Shaw at 1330 Circle Dr. Sam is already on site for that no-heat call. I can text you his ETA or book a follow-up." }
  ];

  root.NOBLE_SEED = function () {
    return {
      version: 4,
      today: TODAY,
      shop: {
        name: "Noble Air Solutions",
        phone: "(850) 688-4466",
        email: "Austen@nobleairsolutions.com",
        address: "3649 Hartsfield Rd, Tallahassee, FL 32303",
        lat: 30.508, lng: -84.348,
        tagline: "Committed to Comfort, Driven by Integrity"
      },
      techs: techs,
      pricebook: pricebook,
      customers: customers,
      locations: locations,
      equipment: equipment,
      jobs: jobs,
      estimates: estimates,
      invoices: invoices,
      memberships: memberships,
      campaigns: campaigns,
      reviews: reviews,
      missedCalls: missedCalls,
      leads: leads,
      activity: activity,
      receptionist: receptionist,
      followups: [
        { id: "f1", customerId: "c4", text: "Call James after estimate visit", due: TODAY, done: false },
        { id: "f2", customerId: "c14", text: "Follow up on open replacement estimate", due: "2026-12-24", done: false }
      ]
    };
  };

  root.NOBLE_PMT = pmt;
  root.NOBLE_TODAY = TODAY;
})(window);
