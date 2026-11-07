export type Role = "Employee" | "HR" | "Admin";

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation: string;
  department: string;
  managerId: string | null;
  phone: string;
  joined: string; // ISO
  location: string;
  salary: number; // monthly gross ₹
  mlEligible?: boolean; // eligible for Menstrual Leave (set by HR)
}

const avatarColors = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];
export const avatarTone = (id: string) => avatarColors[parseInt(id.replace(/\D/g, "")) % avatarColors.length];
export const initials = (n: string) => n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

// Shift rules: 9 working hours, flexible any time within the 08:00 AM – 08:00 PM window.
// Checking in after 11:00 AM leaves fewer than 9 hours before 8 PM, so it is marked Late.
export const SHIFT_HOURS = 9;
export const SHIFT_WINDOW_START = "08:00 AM";
export const SHIFT_WINDOW_END = "08:00 PM";
export const LATE_AFTER = "11:00"; // 24h, compared against HH:MM check-in strings

export const employees: Employee[] = [
  { id: "IOTA001", name: "Dr. Rajesh Menon", email: "admin@iotadiagnostic.in", role: "Admin", designation: "Chief Executive Officer", department: "Administration", managerId: null, phone: "+91 98200 11001", joined: "2015-04-01", location: "Mumbai HQ", salary: 450000 },
  { mlEligible: true, id: "IOTA002", name: "Priya Sharma", email: "hr@iotadiagnostic.in", role: "HR", designation: "HR Manager", department: "HR", managerId: "IOTA001", phone: "+91 98200 11002", joined: "2017-06-12", location: "Mumbai HQ", salary: 145000 },
  { id: "IOTA003", name: "Dr. Ananya Iyer", email: "ananya.iyer@iotadiagnostic.in", role: "Employee", designation: "Head of Pathology", department: "Pathology", managerId: "IOTA001", phone: "+91 98200 11003", joined: "2016-09-05", location: "Mumbai HQ", salary: 260000 },
  { id: "IOTA004", name: "Dr. Vikram Singh", email: "vikram.singh@iotadiagnostic.in", role: "Employee", designation: "Head of Radiology", department: "Radiology", managerId: "IOTA001", phone: "+91 98200 11004", joined: "2018-01-15", location: "Pune Centre", salary: 240000 },
  { id: "IOTA005", name: "Arjun Patel", email: "employee@iotadiagnostic.in", role: "Employee", designation: "Senior Lab Technician", department: "Laboratory", managerId: "IOTA008", phone: "+91 98200 11005", joined: "2020-03-02", location: "Mumbai HQ", salary: 62000 },
  { id: "IOTA006", name: "Neha Kulkarni", email: "neha.kulkarni@iotadiagnostic.in", role: "Employee", designation: "Pathologist", department: "Pathology", managerId: "IOTA003", phone: "+91 98200 11006", joined: "2019-07-22", location: "Mumbai HQ", salary: 150000 },
  { id: "IOTA007", name: "Rohan Gupta", email: "rohan.gupta@iotadiagnostic.in", role: "Employee", designation: "Radiographer", department: "Radiology", managerId: "IOTA004", phone: "+91 98200 11007", joined: "2021-02-10", location: "Pune Centre", salary: 58000 },
  { id: "IOTA008", name: "Kavita Reddy", email: "kavita.reddy@iotadiagnostic.in", role: "Employee", designation: "Lab Operations Manager", department: "Laboratory", managerId: "IOTA001", phone: "+91 98200 11008", joined: "2017-11-30", location: "Mumbai HQ", salary: 120000 },
  { id: "IOTA009", name: "Sameer Joshi", email: "sameer.joshi@iotadiagnostic.in", role: "Employee", designation: "Operations Head", department: "Operations", managerId: "IOTA001", phone: "+91 98200 11009", joined: "2018-05-14", location: "Mumbai HQ", salary: 135000 },
  { id: "IOTA010", name: "Meera Nair", email: "meera.nair@iotadiagnostic.in", role: "Employee", designation: "Finance Controller", department: "Finance", managerId: "IOTA001", phone: "+91 98200 11010", joined: "2018-08-01", location: "Mumbai HQ", salary: 140000 },
  { id: "IOTA011", name: "Aditya Rao", email: "aditya.rao@iotadiagnostic.in", role: "Employee", designation: "IT Manager", department: "IT", managerId: "IOTA001", phone: "+91 98200 11011", joined: "2019-01-07", location: "Mumbai HQ", salary: 125000 },
  { id: "IOTA012", name: "Sneha Desai", email: "sneha.desai@iotadiagnostic.in", role: "Employee", designation: "Accounts Executive", department: "Finance", managerId: "IOTA010", phone: "+91 98200 11012", joined: "2022-04-18", location: "Mumbai HQ", salary: 48000 },
  { id: "IOTA013", name: "Karan Mehta", email: "karan.mehta@iotadiagnostic.in", role: "Employee", designation: "Systems Administrator", department: "IT", managerId: "IOTA011", phone: "+91 98200 11013", joined: "2021-09-13", location: "Pune Centre", salary: 70000 },
  { id: "IOTA014", name: "Pooja Verma", email: "pooja.verma@iotadiagnostic.in", role: "Employee", designation: "Phlebotomist", department: "Laboratory", managerId: "IOTA008", phone: "+91 98200 11014", joined: "2023-01-09", location: "Thane Centre", salary: 32000, mlEligible: true },
  { id: "IOTA015", name: "Imran Khan", email: "imran.khan@iotadiagnostic.in", role: "Employee", designation: "Front Desk Coordinator", department: "Operations", managerId: "IOTA009", phone: "+91 98200 11015", joined: "2022-10-03", location: "Thane Centre", salary: 30000 },
  { id: "IOTA016", name: "Divya Pillai", email: "divya.pillai@iotadiagnostic.in", role: "Employee", designation: "HR Executive", department: "HR", managerId: "IOTA002", phone: "+91 98200 11016", joined: "2023-06-19", location: "Mumbai HQ", salary: 45000 },
  { id: "IOTA017", name: "Harsh Agarwal", email: "harsh.agarwal@iotadiagnostic.in", role: "Employee", designation: "MRI Technologist", department: "Radiology", managerId: "IOTA004", phone: "+91 98200 11017", joined: "2020-12-01", location: "Pune Centre", salary: 64000 },
  { id: "IOTA018", name: "Lakshmi Krishnan", email: "lakshmi.k@iotadiagnostic.in", role: "Employee", designation: "Admin Executive", department: "Administration", managerId: "IOTA001", phone: "+91 98200 11018", joined: "2021-05-24", location: "Mumbai HQ", salary: 40000 },
];


export const departments = ["HR", "Laboratory", "Pathology", "Radiology", "Operations", "Finance", "Administration", "IT"];

export const holidays = [
  { date: "2026-01-26", name: "Republic Day", type: "National" },
  { date: "2026-03-04", name: "Holi", type: "Festival" },
  { date: "2026-03-20", name: "Gudi Padwa", type: "Regional" },
  { date: "2026-04-03", name: "Good Friday", type: "Festival" },
  { date: "2026-05-01", name: "Maharashtra Day", type: "Regional" },
  { date: "2026-08-15", name: "Independence Day", type: "National" },
  { date: "2026-09-14", name: "Ganesh Chaturthi", type: "Festival" },
  { date: "2026-10-02", name: "Gandhi Jayanti", type: "National" },
  { date: "2026-10-20", name: "Dussehra", type: "Festival" },
  { date: "2026-11-08", name: "Diwali (Lakshmi Puja)", type: "Festival" },
  { date: "2026-11-10", name: "Diwali (Balipratipada)", type: "Festival" },
  { date: "2026-11-24", name: "Guru Nanak Jayanti", type: "Optional" },
  { date: "2026-12-25", name: "Christmas", type: "Festival" },
  { date: "2027-01-01", name: "New Year's Day", type: "Optional" },
  { date: "2027-01-26", name: "Republic Day", type: "National" },
];

export interface LeaveType { key: string; name: string; /** null = no fixed annual count; granted as and when earned */ total: number | null }

export const leaveTypes: LeaveType[] = [
  { key: "CL", name: "Casual Leave", total: 12 },
  { key: "SL", name: "Sick Leave", total: 6 },
  { key: "EL", name: "Earned Leave", total: 12 },
  { key: "CO", name: "Comp Off", total: null } /* granted per holiday/weekend day worked — no fixed annual count */,
  { key: "ML", name: "Menstrual Leave", total: 12 } /* max 1/month, no carry-forward or encashment */,
];

export type Status = "Pending" | "Approved" | "Rejected" | "Open" | "In Progress" | "Resolved" | "Closed" | "Paid" | "Withdrawn";

export interface LeaveRequest { id: string; empId: string; type: string; from: string; to: string; days: number; halfDay: boolean; reason: string; attachment?: string; status: Status; appliedOn: string; }
export const seedLeaves: LeaveRequest[] = [
  { id: "LV-1001", empId: "IOTA005", type: "CL", from: "2026-09-08", to: "2026-09-09", days: 2, halfDay: false, reason: "Family function in Nashik", status: "Approved", appliedOn: "2026-09-01" },
  { id: "LV-1002", empId: "IOTA005", type: "SL", from: "2026-10-06", to: "2026-10-06", days: 1, halfDay: false, reason: "Fever", status: "Approved", appliedOn: "2026-10-06" },
  { id: "LV-1003", empId: "IOTA005", type: "EL", from: "2026-11-02", to: "2026-11-04", days: 3, halfDay: false, reason: "Pre-Diwali travel", status: "Pending", appliedOn: "2026-10-20" },
  { id: "LV-1004", empId: "IOTA006", type: "CL", from: "2026-10-27", to: "2026-10-27", days: 1, halfDay: false, reason: "Personal work", status: "Pending", appliedOn: "2026-10-21" },
  { id: "LV-1005", empId: "IOTA007", type: "EL", from: "2026-10-12", to: "2026-10-16", days: 5, halfDay: false, reason: "Vacation to Goa", status: "Approved", appliedOn: "2026-09-25" },
  { id: "LV-1006", empId: "IOTA014", type: "SL", from: "2026-10-29", to: "2026-10-29", days: 0.5, halfDay: true, reason: "Doctor appointment", status: "Pending", appliedOn: "2026-10-22" },
];

export interface Regularization { id: string; empId: string; date: string; inTime: string; outTime: string; reason: string; status: Status; }
export const seedRegularizations: Regularization[] = [
  { id: "RG-201", empId: "IOTA005", date: "2026-10-14", inTime: "08:05", outTime: "20:02", reason: "Biometric not working", status: "Approved" },
  { id: "RG-202", empId: "IOTA005", date: "2026-10-19", inTime: "07:58", outTime: "20:10", reason: "Forgot to check out", status: "Pending" },
  { id: "RG-203", empId: "IOTA013", date: "2026-10-20", inTime: "08:00", outTime: "19:55", reason: "On-site visit at Pune Centre", status: "Pending" },
];

export interface Ticket { id: string; empId: string; category: "HR" | "IT" | "Admin" | "Finance"; subject: string; description: string; priority: "Low" | "Medium" | "High"; status: Status; createdOn: string; replies: { by: string; text: string; at: string }[]; }
export const seedTickets: Ticket[] = [
  { id: "TK-501", empId: "IOTA005", category: "IT", subject: "LIS login issue", description: "Unable to log in to the Lab Information System since morning.", priority: "High", status: "In Progress", createdOn: "2026-10-21", replies: [{ by: "Karan Mehta", text: "Resetting your credentials, please try in 30 minutes.", at: "2026-10-21T10:20:00" }] },
  { id: "TK-502", empId: "IOTA005", category: "HR", subject: "Form 16 copy", description: "Need a copy of Form 16 for FY 2025-26.", priority: "Low", status: "Resolved", createdOn: "2026-09-12", replies: [{ by: "Divya Pillai", text: "Shared on your email.", at: "2026-09-13T11:00:00" }] },
  { id: "TK-503", empId: "IOTA014", category: "Admin", subject: "Uniform size change", description: "Need size M lab coat instead of L.", priority: "Medium", status: "Open", createdOn: "2026-10-22", replies: [] },
];

export interface Reimbursement { id: string; empId: string; category: string; amount: number; date: string; description: string; receipt?: string; status: Status; }
export const seedReimbursements: Reimbursement[] = [
  { id: "RB-301", empId: "IOTA005", category: "Travel", amount: 1850, date: "2026-10-09", description: "Cab to Thane centre for sample pickup", receipt: "uber_receipt.pdf", status: "Paid" },
  { id: "RB-302", empId: "IOTA005", category: "Training", amount: 4500, date: "2026-10-15", description: "NABL workshop registration", receipt: "nabl_invoice.pdf", status: "Pending" },
  { id: "RB-303", empId: "IOTA017", category: "Food", amount: 640, date: "2026-10-18", description: "Team dinner during night shift", receipt: "bill.jpg", status: "Pending" },
];

export interface Separation { id: string; empId: string; reason: string; resignationDate: string; lastWorkingDay: string; comments: string; status: Status; }

export interface Asset { id: string; empId: string; name: string; category: string; serial: string; assignedOn: string; condition: string; returnStatus: "In Use" | "Return Requested" | "Returned"; }
export const seedAssets: Asset[] = [
  { id: "AST-01", empId: "IOTA005", name: "Dell Latitude 5440", category: "Laptop", serial: "DL5440-88213", assignedOn: "2024-02-10", condition: "Good", returnStatus: "In Use" },
  { id: "AST-02", empId: "IOTA005", name: "Lab Coat (Set of 2)", category: "Uniform", serial: "UNI-L-0451", assignedOn: "2025-06-01", condition: "Good", returnStatus: "In Use" },
  { id: "AST-03", empId: "IOTA005", name: "Access Card", category: "Security", serial: "AC-MUM-1185", assignedOn: "2020-03-02", condition: "Good", returnStatus: "In Use" },
  { id: "AST-04", empId: "IOTA005", name: "Logitech Headset H390", category: "Accessory", serial: "LG-H390-7721", assignedOn: "2023-08-14", condition: "Fair", returnStatus: "In Use" },
];

export interface Job { id: string; title: string; department: string; location: string; experience: string; type: string; posted: string; description: string; skills: string[]; }
export const jobs: Job[] = [
  { id: "JOB-11", title: "Senior Histopathology Technician", department: "Pathology", location: "Mumbai HQ", experience: "4-6 yrs", type: "Full-time", posted: "2026-10-12", description: "Handle tissue processing, embedding, microtomy and staining with strict QC under NABL norms.", skills: ["Microtomy", "H&E Staining", "NABL"] },
  { id: "JOB-12", title: "CT Scan Technologist", department: "Radiology", location: "Pune Centre", experience: "2-4 yrs", type: "Full-time", posted: "2026-10-05", description: "Operate 128-slice CT scanner, ensure patient safety and image quality.", skills: ["CT", "Contrast protocols", "PACS"] },
  { id: "JOB-13", title: "Data Analyst", department: "IT", location: "Mumbai HQ", experience: "1-3 yrs", type: "Full-time", posted: "2026-10-18", description: "Build dashboards for lab TAT, sample volumes and revenue analytics.", skills: ["SQL", "Power BI", "Python"] },
  { id: "JOB-14", title: "Centre Operations Executive", department: "Operations", location: "Thane Centre", experience: "2-3 yrs", type: "Full-time", posted: "2026-09-28", description: "Manage centre schedules, patient flow and home collection logistics.", skills: ["Scheduling", "Customer service"] },
  { id: "JOB-15", title: "Payroll Associate", department: "Finance", location: "Mumbai HQ", experience: "1-2 yrs", type: "Contract", posted: "2026-10-20", description: "Process monthly payroll, PF/ESI compliance and reimbursements.", skills: ["Payroll", "Excel", "Tally"] },
];

export const policies = [
  { id: "POL-1", title: "Attendance & Shift Policy", category: "Attendance", updated: "2026-10-29", summary: "Flexible 9-hour shift, any time between 08:00 AM and 08:00 PM. Check-in after 11:00 AM is marked late.", body: "1. Employees work a 9-hour shift, flexible any time within the 08:00 AM to 08:00 PM IST window.\n2. Check-in after 11:00 AM is marked Late, as 9 hours can no longer be completed before 08:00 PM.\n3. Three late marks in a calendar month result in a half-day deduction.\n4. Missed punches must be regularized within 7 days.\n5. All work must end by 08:00 PM; no night shifts." },
  { id: "POL-2", title: "Leave Policy", category: "Leave", updated: "2026-04-01", summary: "Annual entitlement: 12 CL, 6 SL, 12 EL. EL can be carried forward up to 45 days.", body: "1. Casual Leave: 12 days per year, max 3 consecutive days.\n2. Sick Leave: 6 days per year; medical certificate required beyond 2 days.\n3. Earned Leave: 12 days per year, carry-forward up to 45 days.\n4. Leave must be applied at least 3 days in advance except emergencies.\n5. Comp Off is granted for each holiday or weekend day worked, so there is no fixed annual count; it must be availed within 60 days of earning and cannot be carried forward or encashed.\n6. Menstrual Leave (eligible employees only): max 1 day per calendar month, at least 21 days between requests. No carry-forward or encashment. The leave type is visible only to HR and Super Admin." },
  { id: "POL-3", title: "Code of Conduct", category: "Conduct", updated: "2025-12-15", summary: "Professional behaviour, patient confidentiality and zero tolerance for harassment.", body: "1. Treat patients and colleagues with dignity.\n2. Patient data is confidential under applicable data protection laws.\n3. Zero tolerance towards harassment (POSH Act, 2013).\n4. Report conflicts of interest to HR." },
  { id: "POL-4", title: "Biosafety & Lab Hygiene", category: "Safety", updated: "2026-02-10", summary: "PPE mandatory in lab zones, biomedical waste segregation as per BMW Rules 2016.", body: "1. PPE including gloves, coats and masks is mandatory in lab areas.\n2. Segregate biomedical waste into colour-coded bins.\n3. Report needle-stick injuries within 1 hour.\n4. Spill kits must be checked weekly." },
  { id: "POL-5", title: "Travel & Reimbursement Policy", category: "Finance", updated: "2026-01-05", summary: "Claims must be submitted within 30 days with valid receipts.", body: "1. Submit claims within 30 days of expense.\n2. Local travel by cab reimbursed at actuals up to ₹2,000/day.\n3. Meal allowance up to ₹500 per night shift.\n4. Approved claims are paid with the next payroll." },
  { id: "POL-6", title: "IT & Data Security Policy", category: "IT", updated: "2026-03-18", summary: "Use only company-approved devices; never share LIS credentials.", body: "1. Passwords must be changed every 90 days.\n2. Do not share LIS/PACS credentials.\n3. USB storage is disabled on clinical systems.\n4. Report phishing emails to it@iotadiagnostic.in." },
];

export interface Notice { id: string; title: string; body: string; kind: "Announcement" | "Reminder" | "Approval" | "Alert"; at: string; read: boolean; }
export const seedNotifications: Notice[] = [
  { id: "N1", title: "Diwali celebrations on 7 Nov", body: "Join us at the Mumbai HQ cafeteria at 5 PM for Diwali celebrations and sweets.", kind: "Announcement", at: "2026-10-23T10:00:00", read: false },
  { id: "N2", title: "Regularization pending", body: "Your regularization request for 19 Oct is awaiting manager approval.", kind: "Approval", at: "2026-10-22T15:30:00", read: false },
  { id: "N3", title: "Submit investment declarations", body: "Last date to submit tax investment proofs is 30 Nov 2026.", kind: "Reminder", at: "2026-10-21T09:15:00", read: false },
  { id: "N4", title: "Sick leave approved", body: "Your sick leave for 06 Oct 2026 has been approved by Kavita Reddy.", kind: "Approval", at: "2026-10-07T11:00:00", read: true },
  { id: "N5", title: "Fire drill on 28 Oct", body: "A mandatory fire drill will be conducted at 11:00 AM at all centres.", kind: "Alert", at: "2026-10-20T08:30:00", read: true },
  { id: "N6", title: "Payslip for September released", body: "Your payslip for September 2026 is now available.", kind: "Announcement", at: "2026-10-01T09:00:00", read: true },
];

// Deterministic attendance history for the last N days
export interface AttendanceDay { date: string; in: string | null; out: string | null; hours: number; status: "Present" | "Late" | "Absent" | "Leave" | "Holiday" | "Weekend"; }
function seeded(n: number) { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); }
export function attendanceHistory(empId: string, days = 60, today = new Date()): AttendanceDay[] {
  const out: AttendanceDay[] = [];
  const salt = parseInt(empId.replace(/\D/g, ""));
  const hol = new Set(holidays.map((h) => h.date));
  for (let i = days; i >= 1; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const iso = toISO(d);
    const r = seeded(i * 31 + salt);
    if (d.getDay() === 0) { out.push({ date: iso, in: null, out: null, hours: 0, status: "Weekend" }); continue; }
    if (hol.has(iso)) { out.push({ date: iso, in: null, out: null, hours: 0, status: "Holiday" }); continue; }
    if (r < 0.04) { out.push({ date: iso, in: null, out: null, hours: 0, status: "Absent" }); continue; }
    if (r < 0.09) { out.push({ date: iso, in: null, out: null, hours: 0, status: "Leave" }); continue; }
    const late = r > 0.86;
    const inMin = late ? 8 * 60 + 16 + Math.floor(r * 30) : 7 * 60 + 45 + Math.floor(r * 28);
    const outMin = 19 * 60 + 50 + Math.floor(seeded(i + salt) * 35);
    out.push({ date: iso, in: hm(inMin), out: hm(outMin), hours: +((outMin - inMin) / 60).toFixed(2), status: late ? "Late" : "Present" });
  }
  return out;
}
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function payslip(emp: Employee, month: string) {
  const g = emp.salary;
  const basic = Math.round(g * 0.4), hra = Math.round(g * 0.2), special = Math.round(g * 0.25), conveyance = 1600, medical = 1250;
  const other = g - basic - hra - special - conveyance - medical;
  const pf = Math.min(Math.round(basic * 0.12), 1800), pt = 200, tds = Math.round(Math.max(0, g - 50000) * 0.1), esi = g <= 21000 ? Math.round(g * 0.0075) : 0;
  const earnings = [["Basic", basic], ["House Rent Allowance", hra], ["Special Allowance", special], ["Conveyance", conveyance], ["Medical Allowance", medical], ["Other Allowance", other]] as [string, number][];
  const deductions = [["Provident Fund", pf], ["Professional Tax", pt], ["Income Tax (TDS)", tds], ["ESI", esi]] as [string, number][];
  const totalE = earnings.reduce((s, [, v]) => s + v, 0), totalD = deductions.reduce((s, [, v]) => s + v, 0);
  return { month, earnings, deductions, gross: totalE, totalDeductions: totalD, net: totalE - totalD };
}
export type Holiday = (typeof holidays)[number];
