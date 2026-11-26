// HearthLedger seed data — the canonical November 2026 dataset for the
// Morales-Chen household. Every figure below reconciles: income $9,420.00
// (5 transactions) minus spending $6,222.00 (28 transactions) equals
// savings $3,198.00, a 33.95% savings rate, against $6,400.00 of budgets
// ($178.00 remaining, 97.2% used).
window.HL = window.HL || {};

HL.SEED = {
  version: 1,
  household: {
    name: "Morales-Chen Household",
    month: "2026-11",
    monthLabel: "November 2026",
    savingsGoal: 3000.00,
    members: ["Elena", "David", "Maya"],
    currency: "USD"
  },
  categories: [
    { id: "cat_housing",    name: "Housing",               budget: 2650.00, color: "#1E4D3B", icon: "home" },
    { id: "cat_childcare",  name: "Childcare & School",    budget: 920.00,  color: "#3A6B9F", icon: "school" },
    { id: "cat_groceries",  name: "Groceries",             budget: 850.00,  color: "#2E7D5B", icon: "cart" },
    { id: "cat_household",  name: "Household & Personal",  budget: 480.00,  color: "#8C6D51", icon: "tag" },
    { id: "cat_dining",     name: "Dining & Coffee",       budget: 320.00,  color: "#C85A32", icon: "cup" },
    { id: "cat_utilities",  name: "Utilities & Internet",  budget: 380.00,  color: "#6C7A89", icon: "bolt" },
    { id: "cat_transport",  name: "Transportation",        budget: 460.00,  color: "#D49A2A", icon: "car" },
    { id: "cat_health",     name: "Health & Wellness",     budget: 340.00,  color: "#7B5EA7", icon: "heart" }
  ],
  transactions: [
    // ---- Income (5) — $9,420.00 ----
    { id: "tx_001", date: "2026-11-01", description: "Elena Morales \u2014 Payroll (Biweekly #1)", type: "income", categoryId: null, member: "Elena", account: "Joint Checking", amount: 2150.00, note: "" },
    { id: "tx_002", date: "2026-11-01", description: "David Chen \u2014 Payroll (Biweekly #1)", type: "income", categoryId: null, member: "David", account: "Joint Checking", amount: 2360.00, note: "" },
    { id: "tx_003", date: "2026-11-15", description: "Elena Morales \u2014 Payroll (Biweekly #2)", type: "income", categoryId: null, member: "Elena", account: "Joint Checking", amount: 2150.00, note: "" },
    { id: "tx_004", date: "2026-11-15", description: "David Chen \u2014 Payroll (Biweekly #2)", type: "income", categoryId: null, member: "David", account: "Joint Checking", amount: 2360.00, note: "" },
    { id: "tx_005", date: "2026-11-20", description: "Elena Morales \u2014 Freelance Icon Design", type: "income", categoryId: null, member: "Elena", account: "Joint Checking", amount: 400.00, note: "Icon set for Northwind Studio" },
    // ---- Week 1, Nov 1-7 — $4,050.20 ----
    { id: "tx_006", date: "2026-11-01", description: "Oakridge Mortgage Servicing", type: "expense", categoryId: "cat_housing", member: "Shared", account: "Joint Checking", amount: 2485.00, note: "" },
    { id: "tx_007", date: "2026-11-01", description: "Maplewood After-School Program", type: "expense", categoryId: "cat_childcare", member: "Maya", account: "Joint Checking", amount: 680.00, note: "After-school care, November" },
    { id: "tx_008", date: "2026-11-02", description: "Harvest Market Co-op", type: "expense", categoryId: "cat_groceries", member: "Shared", account: "Rewards Card", amount: 174.60, note: "" },
    { id: "tx_009", date: "2026-11-03", description: "Beacon Mutual Home Insurance", type: "expense", categoryId: "cat_housing", member: "Shared", account: "Joint Checking", amount: 165.00, note: "Annual premium, prorated" },
    { id: "tx_010", date: "2026-11-04", description: "Copper Kettle Roasters", type: "expense", categoryId: "cat_dining", member: "Elena", account: "Rewards Card", amount: 18.40, note: "" },
    { id: "tx_011", date: "2026-11-04", description: "Metro Transit Monthly Pass", type: "expense", categoryId: "cat_transport", member: "Elena", account: "Rewards Card", amount: 85.00, note: "" },
    { id: "tx_012", date: "2026-11-05", description: "Riverbend Swim Club (Maya lessons)", type: "expense", categoryId: "cat_childcare", member: "Maya", account: "Rewards Card", amount: 145.00, note: "Maya swim lessons" },
    { id: "tx_013", date: "2026-11-06", description: "Heartland Electric & Gas", type: "expense", categoryId: "cat_utilities", member: "Shared", account: "Joint Checking", amount: 184.70, note: "" },
    { id: "tx_014", date: "2026-11-07", description: "Soba & Cedar Kitchen (Friday dinner)", type: "expense", categoryId: "cat_dining", member: "Shared", account: "Rewards Card", amount: 112.50, note: "Friday dinner" },
    // ---- Week 2, Nov 8-14 — $729.65 ----
    { id: "tx_015", date: "2026-11-08", description: "Trader's Pantry", type: "expense", categoryId: "cat_groceries", member: "Shared", account: "Rewards Card", amount: 158.25, note: "" },
    { id: "tx_016", date: "2026-11-09", description: "Northstar Fuel Station", type: "expense", categoryId: "cat_transport", member: "David", account: "Rewards Card", amount: 56.40, note: "" },
    { id: "tx_017", date: "2026-11-09", description: "Alder Hardware (Weatherstripping)", type: "expense", categoryId: "cat_household", member: "David", account: "Rewards Card", amount: 88.50, note: "" },
    { id: "tx_018", date: "2026-11-10", description: "ClearFiber Home Internet", type: "expense", categoryId: "cat_utilities", member: "Shared", account: "Joint Checking", amount: 79.00, note: "" },
    { id: "tx_019", date: "2026-11-11", description: "Cedarview Dental (Maya checkup)", type: "expense", categoryId: "cat_health", member: "Maya", account: "HSA Debit", amount: 65.00, note: "Maya checkup" },
    { id: "tx_020", date: "2026-11-12", description: "Oak Grove Elementary (Book fair)", type: "expense", categoryId: "cat_childcare", member: "Maya", account: "Joint Checking", amount: 95.00, note: "Book fair" },
    { id: "tx_021", date: "2026-11-13", description: "Elm Street Bakery", type: "expense", categoryId: "cat_dining", member: "David", account: "Rewards Card", amount: 24.70, note: "" },
    { id: "tx_022", date: "2026-11-14", description: "Harvest Market Co-op", type: "expense", categoryId: "cat_groceries", member: "Shared", account: "Rewards Card", amount: 162.80, note: "" },
    // ---- Week 3, Nov 15-21 — $729.50 ----
    { id: "tx_023", date: "2026-11-16", description: "Municipal Water & Trash", type: "expense", categoryId: "cat_utilities", member: "Shared", account: "Joint Checking", amount: 82.50, note: "" },
    { id: "tx_024", date: "2026-11-16", description: "Pine & Loom (Maya winter coat)", type: "expense", categoryId: "cat_household", member: "Maya", account: "Rewards Card", amount: 164.00, note: "Winter coat, size 8" },
    { id: "tx_025", date: "2026-11-17", description: "Cornerstone Pharmacy", type: "expense", categoryId: "cat_health", member: "Elena", account: "HSA Debit", amount: 78.00, note: "" },
    { id: "tx_026", date: "2026-11-18", description: "Harbor Auto Insurance", type: "expense", categoryId: "cat_transport", member: "Shared", account: "Joint Checking", amount: 112.00, note: "6-month premium" },
    { id: "tx_027", date: "2026-11-19", description: "Marigold Bistro (Anniversary dinner)", type: "expense", categoryId: "cat_dining", member: "Shared", account: "Rewards Card", amount: 168.00, note: "Our 12th anniversary" },
    { id: "tx_028", date: "2026-11-21", description: "Community Rec Center Membership", type: "expense", categoryId: "cat_health", member: "Shared", account: "Rewards Card", amount: 125.00, note: "Family membership" },
    // ---- Week 4, Nov 22-30 — $712.65 ----
    { id: "tx_029", date: "2026-11-22", description: "Valley Butcher & Farm (Thanksgiving)", type: "expense", categoryId: "cat_groceries", member: "Shared", account: "Rewards Card", amount: 248.35, note: "Thanksgiving turkey + sides" },
    { id: "tx_030", date: "2026-11-23", description: "Civic Library & Bookshop (Gifts)", type: "expense", categoryId: "cat_household", member: "Elena", account: "Rewards Card", amount: 179.50, note: "" },
    { id: "tx_031", date: "2026-11-24", description: "Northstar Fuel Station", type: "expense", categoryId: "cat_transport", member: "David", account: "Rewards Card", amount: 41.40, note: "" },
    { id: "tx_032", date: "2026-11-25", description: "Brick Oven Pizzeria (Takeout)", type: "expense", categoryId: "cat_dining", member: "Shared", account: "Rewards Card", amount: 95.00, note: "Takeout" },
    { id: "tx_033", date: "2026-11-27", description: "Trader's Pantry", type: "expense", categoryId: "cat_groceries", member: "Shared", account: "Rewards Card", amount: 148.40, note: "" }
  ],
  settings: {}
};

// Deep-clone the seed so the live state never mutates the canonical copy.
HL.cloneSeed = function () {
  return JSON.parse(JSON.stringify(HL.SEED));
};
