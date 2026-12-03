import { addDays, todayStr, calcInvoice } from '../utils/helpers';

const FIRST = [['Amit', 'Male'], ['Neha', 'Female'], ['Vijay', 'Male'], ['Pooja', 'Female'], ['Karan', 'Male'], ['Anita', 'Female'], ['Suresh', 'Male'], ['Kavita', 'Female'], ['Manish', 'Male'], ['Ritu', 'Female'], ['Deepak', 'Male'], ['Meena', 'Female'], ['Arjun', 'Male'], ['Divya', 'Female'], ['Nitin', 'Male'], ['Swati', 'Female']];
const LAST = ['Yadav', 'Gupta', 'Mishra', 'Reddy', 'Khan', 'Joshi', 'Chauhan', 'Kaur'];
const BLOOD = ['A+', 'B+', 'O+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
const COND = ['Hypertension', 'Diabetes', 'Fever', 'Migraine', 'Fracture', 'Skin allergy', 'Asthma', 'Back pain', 'Typhoid', 'Anemia', 'Thyroid', 'Arthritis'];

export function buildSeed() {
  const today = todayStr();

  // ---------- doctors ----------
  const docRows = [
    ['Anil Mehta', 'Cardiology', 18, 900], ['Sunita Rao', 'Neurology', 14, 1000], ['Rakesh Gupta', 'General Medicine', 10, 500],
    ['Neha Kapoor', 'Dermatology', 8, 700], ['Vikram Joshi', 'Orthopedics', 16, 800], ['Anjali Desai', 'Gynecology', 12, 800],
    ['Sanjay Malhotra', 'Pediatrics', 15, 600], ['Pooja Nair', 'ENT', 9, 600],
  ];
  const doctors = docRows.map(([name, specialization, experience, fee], i) => ({
    id: `doc${i}`, code: `DR-${101 + i}`, name: `Dr. ${name}`, specialization, experience, fee,
    phone: `98100${String(10000 + i * 1371).slice(0, 5)}`, email: `${name.split(' ')[0].toLowerCase()}@medimate.com`,
    qualification: 'MBBS, MD', days: i % 2 ? 'Mon - Sat' : 'Mon - Fri', timing: '09:00 AM - 05:00 PM', status: i === 7 ? 'On Leave' : 'Available',
  }));

  // ---------- patients (36) ----------
  const fixed = [['Rahul Sharma', 'Male', 45], ['Priya Verma', 'Female', 32], ['Aman Singh', 'Male', 28], ['Sneha Patel', 'Female', 26], ['Rohit Kumar', 'Male', 51]];
  const patients = Array.from({ length: 36 }, (_, i) => {
    const f = fixed[i];
    const [fn, g] = FIRST[i % 16];
    const name = f ? f[0] : `${fn} ${LAST[(i * 3) % 8]}`;
    const status = i >= 5 && i < 25 ? 'Admitted' : i >= 30 ? 'Discharged' : 'Outpatient';
    return {
      id: `pat${i}`, code: `PT-${1001 + i}`, name, age: f ? f[2] : 20 + ((i * 7) % 55), gender: f ? f[1] : g,
      phone: `9${String(100000000 + ((i * 48271317) % 900000000)).padStart(9, '0')}`, email: `${name.split(' ')[0].toLowerCase()}${i}@mail.com`,
      bloodGroup: BLOOD[i % 8], condition: COND[i % COND.length], emergencyContact: `9${String(200000000 + i * 3917).padStart(9, '0')}`,
      address: 'Sector ' + (i + 4) + ', New Delhi', status, createdAt: addDays(-(i % 14)),
    };
  });

  // ---------- wards & beds (30 beds, 20 occupied) ----------
  const wardDefs = [['General Ward', 'G', 10, 800], ['ICU', 'I', 5, 5000], ['Private Room', 'P', 6, 3000], ['Maternity Ward', 'M', 5, 2500], ['Emergency', 'E', 4, 1500]];
  const wards = wardDefs.map(([name, prefix, count, rate], i) => ({ id: `w${i}`, name, prefix, count, rate }));
  const beds = [];
  let k = 0;
  let adm = 5;
  wards.forEach((w) => {
    for (let n = 1; n <= w.count; n++, k++) {
      const occupied = k % 3 !== 2;
      const bed = { id: `${w.id}b${n}`, wardId: w.id, number: `${w.prefix}-${String(n).padStart(2, '0')}`, status: 'Available', patientId: null, admittedOn: null };
      if (occupied) Object.assign(bed, { status: 'Occupied', patientId: `pat${adm++}`, admittedOn: addDays(-(k % 6) - 1) });
      else if (k === 2 || k === 17) bed.status = 'Maintenance';
      beds.push(bed);
    }
  });

  // ---------- appointments ----------
  const apptDefs = [[0, 0, '10:30', 'Confirmed'], [1, 1, '11:00', 'Pending'], [2, 2, '12:30', 'Confirmed'], [3, 3, '13:00', 'Checked In'], [4, 4, '14:00', 'Scheduled']];
  const appointments = apptDefs.map(([p, d, time, status], i) => ({ id: `apt${i}`, patientId: `pat${p}`, doctorId: `doc${d}`, date: today, time, type: 'Consultation', status, notes: '' }));
  const used = new Set(appointments.map((a) => `${a.doctorId}${a.date}${a.time}`));
  const times = ['09:00', '09:30', '10:00', '11:30', '15:00', '16:00'];
  for (let i = 0; i < 30; i++) {
    let off = ((i * 5) % 14) - 7;
    if (off === 0) off = 1;
    const a = { id: `apt${5 + i}`, patientId: `pat${5 + (i % 31)}`, doctorId: `doc${i % 7}`, date: addDays(off), time: times[i % 6], type: i % 4 ? 'Consultation' : 'Follow-up', notes: '' };
    const key = `${a.doctorId}${a.date}${a.time}`;
    if (used.has(key)) continue;
    used.add(key);
    a.status = off < 0 ? (i % 7 === 0 ? 'Cancelled' : 'Completed') : ['Scheduled', 'Pending', 'Confirmed'][i % 3];
    appointments.push(a);
  }

  // ---------- invoices ----------
  const templates = [
    [{ desc: 'Consultation fee', qty: 1, price: 800 }, { desc: 'Blood test (CBC)', qty: 1, price: 450 }],
    [{ desc: 'Bed charges (General)', qty: 3, price: 800 }, { desc: 'Medicines', qty: 1, price: 1850 }],
    [{ desc: 'ECG', qty: 1, price: 600 }, { desc: 'Consultation fee', qty: 1, price: 900 }],
    [{ desc: 'ICU charges', qty: 2, price: 5000 }, { desc: 'Doctor visit', qty: 2, price: 1000 }],
  ];
  const methods = ['Cash', 'UPI', 'Card', 'Insurance'];
  const invoices = Array.from({ length: 18 }, (_, i) => {
    const items = templates[i % 4];
    const discount = i % 5 === 0 ? 5 : 0;
    const tax = 5;
    const paid = i % 4 !== 0;
    return {
      id: `inv${i}`, code: `INV-${2001 + i}`, patientId: `pat${i + 5}`, date: i === 0 ? today : addDays(-(i * 9)),
      items, discount, tax, total: calcInvoice(items, discount, tax).total, status: paid || i === 0 ? 'Paid' : 'Pending',
      method: methods[i % 4], paidOn: paid || i === 0 ? (i === 0 ? today : addDays(-(i * 9))) : null,
    };
  });

  // ---------- pharmacy ----------
  const medRows = [
    ['Paracetamol 500mg', 'Painkiller', 320, 100, 2, 400], ['Amoxicillin 250mg', 'Antibiotic', 140, 60, 12, 300], ['Azithromycin 500mg', 'Antibiotic', 45, 50, 25, 200],
    ['Pantoprazole 40mg', 'Antacid', 210, 80, 8, 500], ['Metformin 500mg', 'Diabetes', 180, 80, 4, 300], ['Amlodipine 5mg', 'Cardiac', 90, 60, 6, 365],
    ['Atorvastatin 10mg', 'Cardiac', 22, 40, 14, 300], ['Cetirizine 10mg', 'Allergy', 260, 80, 3, 540], ['Vitamin D3 60K', 'Vitamin', 75, 50, 55, 420],
    ['Ibuprofen 400mg', 'Painkiller', 130, 70, 3, 28], ['ORS Sachet', 'Hydration', 400, 150, 10, 600], ['Insulin Glargine', 'Diabetes', 18, 25, 450, 150],
    ['Salbutamol Inhaler', 'Respiratory', 40, 30, 180, 365], ['Diclofenac Gel', 'Painkiller', 65, 30, 95, 200],
  ];
  const medicines = medRows.map(([name, category, stock, reorderLevel, price, exp], i) => ({
    id: `med${i}`, code: `MD-${301 + i}`, name, category, stock, reorderLevel, price, expiry: addDays(exp), supplier: ['Cipla', 'Sun Pharma', 'Zydus', 'Lupin'][i % 4],
  }));

  // ---------- staff ----------
  const staffRows = [
    ['Sunita Devi', 'Nurse', 'ICU'], ['Ramesh Kumar', 'Nurse', 'General Ward'], ['Anjali Sharma', 'Receptionist', 'Front Desk'], ['Mohit Jain', 'Pharmacist', 'Pharmacy'],
    ['Kiran Bedi', 'Lab Technician', 'Laboratory'], ['Rajesh Tiwari', 'Accountant', 'Accounts'], ['Pinky Singh', 'Nurse', 'Maternity'], ['Harish Rawat', 'Ward Boy', 'General Ward'],
    ['Deepa Nair', 'Radiologist', 'Radiology'], ['Suman Lata', 'Housekeeping', 'Facility'], ['Vinod Chauhan', 'Security', 'Facility'], ['Lakshmi Iyer', 'Nurse', 'Emergency'],
  ];
  const staff = staffRows.map(([name, role, department], i) => ({
    id: `stf${i}`, code: `ST-${501 + i}`, name, role, department, phone: `9${String(300000000 + i * 91733).padStart(9, '0')}`, email: `${name.split(' ')[0].toLowerCase()}@medimate.com`,
    shift: ['Morning', 'Evening', 'Night'][i % 3], salary: 18000 + i * 2500, status: i === 9 ? 'On Leave' : 'Active', presentOn: i % 4 === 3 || i === 9 ? null : today,
  }));

  // ---------- lab ----------
  const tests = [['Complete Blood Count', 450], ['Blood Sugar (Fasting)', 150], ['Lipid Profile', 700], ['Chest X-Ray', 600], ['ECG', 500], ['MRI Brain', 6500], ['Thyroid Profile', 800], ['Urine Routine', 200]];
  const labTests = tests.map(([test, price], i) => ({
    id: `lab${i}`, code: `LB-${701 + i}`, patientId: `pat${i}`, doctorId: `doc${i % 7}`, test, price, date: addDays(-(i % 4)),
    status: ['Completed', 'Sample Collected', 'Ordered'][i % 3], result: i % 3 === 0 ? 'All values within normal range.' : '', billed: false,
  }));

  return {
    patients, doctors, appointments, wards, beds, invoices, medicines, sales: [], staff, labTests,
    settings: { name: 'MediMate Hospital', address: 'MG Road, New Delhi - 110001', phone: '+91 11 4000 1234', email: 'care@medimate.com' },
  };
}
