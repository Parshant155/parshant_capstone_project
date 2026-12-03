# MediMate – Hospital Management System (React only)

Pure React + Vite + Tailwind app. **No backend needed** – all data is saved in the browser (localStorage),
so every feature works right after `npm run dev`.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
```
Build for deployment: `npm run build` (output in `dist/`). Uses HashRouter, so it works on Vercel / Netlify /
GitHub Pages without any 404-on-refresh setup.

## Login
- Demo admin: **admin@medimate.com / admin123** (button on the login page fills it in)
- Or click *Create an account* and pick a role.

## Modules (all working)
| Module | What you can do |
|---|---|
| Dashboard | Stats cards, today's appointments (any date), bed-occupancy donut, quick access, weekly analytics |
| Patients | Register / edit / delete, search + filters, full profile (appointments, bills, lab), CSV export |
| Doctors | Add / edit / delete, specialization filter, availability, one-click booking |
| Appointments | Book with double-booking check, confirm, check-in, complete, cancel, edit, filters |
| Beds & Wards | Live bed map, admit / discharge (auto bill), maintenance, add / delete wards and beds |
| Laboratory | Order tests, collect sample, enter / view results, add to bill |
| Billing & Payments | Invoices with items, discount & GST, record payments, print invoice, CSV export |
| Pharmacy | Inventory, low-stock + expiry alerts, restock, dispense (reduces stock, optional bill), sales history |
| Staff Management | Add / edit / remove, shifts, daily attendance |
| Reports & Analytics | Revenue, department, gender, age, ward occupancy charts + CSV exports |
| Settings | Profile, password, hospital details (shown on invoices), backup / restore / reset data |

Also: global search, live notification bell, collapsible sidebar, mobile responsive.

## Roles (sidebar access)
Admin: everything • Doctor / Nurse: patients, appointments, beds, lab • Receptionist: patients, doctors,
appointments, beds, billing • Pharmacist: pharmacy • Accountant: billing, reports.

## Notes
- Passwords are SHA-256 hashed in localStorage – fine for a demo / college project; use a real backend for production.
- Data lives only in your browser. Use *Settings > Data & backup* to download / restore it.
