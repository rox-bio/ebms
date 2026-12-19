/**
 * Local Demo Backend (used only when VITE_API_URL / ebms_api_url is not configured).
 * Allows full end-to-end testing of every screen, QR routing, signatures, and analytics.
 */

const DEMO_KEY = 'ebms_demo_db_v1';

function todayOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makePlaceholderSvg(label, bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <rect width="640" height="420" fill="${bg}"/>
    <rect x="36" y="36" width="568" height="348" rx="28" fill="rgba(255,255,255,0.14)"/>
    <text x="320" y="215" text-anchor="middle" fill="#ffffff" font-family="Inter,sans-serif" font-size="34" font-weight="700">${label}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function seedDb() {
  return {
    user: {
      email: 'dttanggol.fo10@dswd.gov.ph',
      fullName: 'DARYL TANGGOL',
      role: 'admin',
    },
    settings: {
      org_name: 'DSWD FO10 — EBMS (Demo Mode)',
      timezone: 'Asia/Manila',
      overdue_frequency: 'daily',
      send_borrow_receipt: false,
    },
    equipment: [
      {
        equipment_no: 'EQ-2026-001',
        description: 'Dell Latitude 5440 Laptop',
        brand: 'Dell',
        model: 'Latitude 5440',
        serial_no: 'DL5440-9821A',
        photo_url: makePlaceholderSvg('Dell Latitude 5440', '#0A3D91'),
        status: 'Available',
        current_txn_id: '',
        registered_by: 'DARYL TANGGOL',
        registered_at: todayOffset(-30) + 'T09:00:00Z',
      },
      {
        equipment_no: 'EQ-2026-002',
        description: 'Epson EB-E01 XGA Projector',
        brand: 'Epson',
        model: 'EB-E01',
        serial_no: 'EP-884120',
        photo_url: makePlaceholderSvg('Epson Projector', '#CE1126'),
        status: 'Borrowed',
        current_txn_id: 'TXN-DEMO-0001',
        registered_by: 'DARYL TANGGOL',
        registered_at: todayOffset(-25) + 'T10:15:00Z',
      },
      {
        equipment_no: 'EQ-2026-003',
        description: 'Sony Alpha a6400 Mirrorless Camera',
        brand: 'Sony',
        model: 'ILCE-6400',
        serial_no: 'SNY-6400-771',
        photo_url: makePlaceholderSvg('Sony a6400 Camera', '#1e293b'),
        status: 'Borrowed',
        current_txn_id: 'TXN-DEMO-0002',
        registered_by: 'DARYL TANGGOL',
        registered_at: todayOffset(-20) + 'T14:00:00Z',
      },
      {
        equipment_no: 'EQ-2026-004',
        description: 'JBL PartyBox Wireless Mic Set',
        brand: 'JBL',
        model: 'PartyBox Mic',
        serial_no: 'JBL-22019',
        photo_url: makePlaceholderSvg('JBL Wireless Mic', '#083278'),
        status: 'Available',
        current_txn_id: '',
        registered_by: 'DARYL TANGGOL',
        registered_at: todayOffset(-12) + 'T11:30:00Z',
      },
    ],
    borrowers: [
      {
        borrower_id: 'BRW-000001',
        full_name: 'MARIA L. SANTOS',
        first_name: 'Maria',
        middle_initial: 'L.',
        last_name: 'Santos',
        contact_no: '0917-555-0142',
        email: 'ml.santos@dswd.gov.ph',
        division: 'Promotive Services Division',
        unit_program: '4Ps Regional PMO',
        created_at: todayOffset(-15) + 'T08:00:00Z',
        updated_at: todayOffset(-4) + 'T08:00:00Z',
      },
      {
        borrower_id: 'BRW-000002',
        full_name: 'JUAN P. DELA CRUZ',
        first_name: 'Juan',
        middle_initial: 'P.',
        last_name: 'Dela Cruz',
        contact_no: '0918-555-0198',
        email: 'jp.delacruz@dswd.gov.ph',
        division: 'Disaster Response Management',
        unit_program: 'DRMD Operations',
        created_at: todayOffset(-10) + 'T09:00:00Z',
        updated_at: todayOffset(0) + 'T09:00:00Z',
      },
    ],
    transactions: [
      {
        txn_id: 'TXN-DEMO-0001',
        equipment_no: 'EQ-2026-002',
        borrower_id: 'BRW-000001',
        purpose: 'Regional Orientation Presentation',
        borrowed_at: todayOffset(-5) + 'T08:30:00Z',
        due_date: todayOffset(-2),
        borrow_signature_file_id: '',
        processed_by_borrow: 'DARYL TANGGOL',
        returned_at: '',
        received_by: '',
        return_signature_file_id: '',
        status: 'Open',
      },
      {
        txn_id: 'TXN-DEMO-0002',
        equipment_no: 'EQ-2026-003',
        borrower_id: 'BRW-000002',
        purpose: 'Field Relief Documentation',
        borrowed_at: todayOffset(-2) + 'T13:15:00Z',
        due_date: todayOffset(0),
        borrow_signature_file_id: '',
        processed_by_borrow: 'DARYL TANGGOL',
        returned_at: '',
        received_by: '',
        return_signature_file_id: '',
        status: 'Open',
      },
    ],
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seeded = seedDb();
  localStorage.setItem(DEMO_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveDb(db) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(db));
}

function daysPastDue(dueDate) {
  const today = new Date().toISOString().slice(0, 10);
  const diff = new Date(today + 'T00:00:00Z') - new Date(dueDate + 'T00:00:00Z');
  return Math.floor(diff / 86400000);
}

export async function demoApiCall(action, payload = {}) {
  await new Promise((r) => setTimeout(r, 220));
  const db = loadDb();

  switch (action) {
    case 'requestOtp':
      return {
        message: 'Demo mode: enter any 6-digit code (e.g. 123456) to sign in.',
      };

    case 'verifyOtp': {
      const code = String(payload.code || '');
      if (!/^\d{6}$/.test(code)) {
        const e = new Error('Enter a valid 6-digit code.');
        e.code = 'OTP_INVALID';
        throw e;
      }
      return {
        token: 'demo-token-' + Date.now(),
        user: {
          email: (payload.email || db.user.email).toLowerCase(),
          fullName: db.user.fullName,
          role: 'admin',
        },
      };
    }

    case 'logout':
      return { loggedOut: true };

    case 'getBootstrap': {
      const unret = await demoApiCall('listUnreturned');
      const openMap = {};
      unret.items.forEach((u) => (openMap[u.txn_id] = u));
      const eq = db.equipment.map((e) => {
        const open = e.current_txn_id ? openMap[e.current_txn_id] : null;
        return {
          ...e,
          is_overdue: open ? open.days_past_due > 0 : false,
          days_past_due: open ? open.days_past_due : 0,
          due_date: open ? open.due_date : '',
          borrower_name: open ? open.borrower_name : '',
        };
      });
      return {
        user: db.user,
        settings: db.settings,
        equipment: eq,
        counts: {
          total: eq.length,
          available: eq.filter((x) => x.status === 'Available').length,
          borrowed: eq.filter((x) => x.status === 'Borrowed').length,
          overdue: unret.items.filter((x) => x.days_past_due > 0).length,
        },
      };
    }

    case 'getEquipment': {
      const no = String(payload.equipment_no || '').trim();
      const eq = db.equipment.find((e) => e.equipment_no.toLowerCase() === no.toLowerCase());
      if (!eq) {
        const e = new Error('Equipment not registered.');
        e.code = 'NOT_FOUND';
        throw e;
      }
      const txns = db.transactions.filter((t) => t.equipment_no === eq.equipment_no);
      const currentTransaction = eq.current_txn_id
        ? txns.find((t) => t.txn_id === eq.current_txn_id) || null
        : null;
      const currentBorrower = currentTransaction
        ? db.borrowers.find((b) => b.borrower_id === currentTransaction.borrower_id) || null
        : null;
      if (currentTransaction) {
        currentTransaction.days_past_due = daysPastDue(currentTransaction.due_date);
      }
      return {
        equipment: eq,
        currentTransaction,
        currentBorrower,
        history: txns.slice().reverse().map((t) => ({
          ...t,
          borrower_name: (db.borrowers.find((b) => b.borrower_id === t.borrower_id) || {}).full_name || '',
        })),
      };
    }

    case 'registerEquipment': {
      const no = String(payload.equipment_no || '').trim();
      if (db.equipment.some((e) => e.equipment_no.toLowerCase() === no.toLowerCase())) {
        const err = new Error(`Equipment No. "${no}" is already registered.`);
        err.code = 'CONFLICT';
        throw err;
      }
      const newEq = {
        equipment_no: no,
        description: payload.description,
        brand: payload.brand,
        model: payload.model || '',
        serial_no: payload.serial_no || '',
        photo_url: payload.photo_base64 || makePlaceholderSvg(no, '#0A3D91'),
        status: 'Available',
        current_txn_id: '',
        registered_by: db.user.fullName,
        registered_at: new Date().toISOString(),
      };
      db.equipment.unshift(newEq);
      saveDb(db);
      return { equipment: newEq };
    }

    case 'borrowEquipment': {
      const eq = db.equipment.find((e) => e.equipment_no === payload.equipment_no);
      if (!eq || eq.status !== 'Available') {
        const err = new Error('Equipment is not available.');
        err.code = 'CONFLICT';
        throw err;
      }
      const fullName = [payload.first_name, payload.middle_initial, payload.last_name]
        .filter(Boolean)
        .join(' ')
        .toUpperCase();
      let br = db.borrowers.find(
        (b) => b.email.toLowerCase() === String(payload.email || '').toLowerCase()
      );
      if (br) {
        Object.assign(br, {
          full_name: fullName,
          first_name: payload.first_name,
          middle_initial: payload.middle_initial || '',
          last_name: payload.last_name,
          contact_no: payload.contact_no,
          division: payload.division,
          unit_program: payload.unit_program || '',
          updated_at: new Date().toISOString(),
        });
      } else {
        br = {
          borrower_id: 'BRW-' + String(db.borrowers.length + 1).padStart(6, '0'),
          full_name: fullName,
          first_name: payload.first_name,
          middle_initial: payload.middle_initial || '',
          last_name: payload.last_name,
          contact_no: payload.contact_no,
          email: payload.email.toLowerCase(),
          division: payload.division,
          unit_program: payload.unit_program || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        db.borrowers.push(br);
      }

      const txnId = 'TXN-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(db.transactions.length + 1).padStart(4, '0');
      db.transactions.push({
        txn_id: txnId,
        equipment_no: eq.equipment_no,
        borrower_id: br.borrower_id,
        purpose: payload.purpose,
        borrowed_at: new Date().toISOString(),
        due_date: payload.due_date,
        borrow_signature_file_id: 'demo-sig',
        processed_by_borrow: db.user.fullName,
        returned_at: '',
        received_by: '',
        return_signature_file_id: '',
        status: 'Open',
      });
      eq.status = 'Borrowed';
      eq.current_txn_id = txnId;
      saveDb(db);
      return { txn_id: txnId, borrower_id: br.borrower_id, status: 'Borrowed' };
    }

    case 'returnEquipment': {
      const eq = db.equipment.find((e) => e.equipment_no === payload.equipment_no);
      if (!eq || eq.status !== 'Borrowed') {
        const err = new Error('Equipment is not currently borrowed.');
        err.code = 'CONFLICT';
        throw err;
      }
      const txn = db.transactions.find((t) => t.txn_id === eq.current_txn_id);
      if (txn) {
        txn.status = 'Returned';
        txn.returned_at = new Date().toISOString();
        txn.received_by = db.user.fullName;
      }
      eq.status = 'Available';
      eq.current_txn_id = '';
      saveDb(db);
      return { status: 'Available', received_by: db.user.fullName };
    }

    case 'listBorrowers':
      return {
        items: db.borrowers.map((b) => ({
          ...b,
          total_borrows: db.transactions.filter((t) => t.borrower_id === b.borrower_id).length,
          open_borrows: db.transactions.filter((t) => t.borrower_id === b.borrower_id && t.status === 'Open').length,
        })),
      };

    case 'getBorrower': {
      const br = db.borrowers.find((b) => b.borrower_id === payload.borrower_id);
      const history = db.transactions
        .filter((t) => t.borrower_id === payload.borrower_id)
        .slice()
        .reverse()
        .map((t) => {
          const eq = db.equipment.find((e) => e.equipment_no === t.equipment_no) || {};
          return {
            ...t,
            equipment_description: eq.description || '',
            equipment_brand: eq.brand || '',
            equipment_photo_url: eq.photo_url || '',
          };
        });
      return { borrower: br, history };
    }

    case 'listUnreturned': {
      const items = db.transactions
        .filter((t) => t.status === 'Open')
        .map((t) => {
          const eq = db.equipment.find((e) => e.equipment_no === t.equipment_no) || {};
          const br = db.borrowers.find((b) => b.borrower_id === t.borrower_id) || {};
          const dpd = daysPastDue(t.due_date);
          return {
            txn_id: t.txn_id,
            equipment_no: t.equipment_no,
            description: eq.description || '',
            brand: eq.brand || '',
            model: eq.model || '',
            serial_no: eq.serial_no || '',
            photo_url: eq.photo_url || '',
            borrower_id: t.borrower_id,
            borrower_name: br.full_name || '',
            borrower_contact: br.contact_no || '',
            borrower_email: br.email || '',
            division: br.division || '',
            unit_program: br.unit_program || '',
            purpose: t.purpose,
            borrowed_at: t.borrowed_at,
            due_date: t.due_date,
            days_past_due: dpd,
            is_due_today: dpd === 0,
          };
        })
        .sort((a, b) => b.days_past_due - a.days_past_due);
      return { items };
    }

    case 'getDashboard': {
      const unret = (await demoApiCall('listUnreturned')).items;
      const overdueCount = unret.filter((u) => u.days_past_due > 0).length;
      const available = db.equipment.filter((e) => e.status === 'Available').length;
      const borrowed = db.equipment.filter((e) => e.status === 'Borrowed').length;
      const divCounts = {};
      db.transactions.forEach((t) => {
        const br = db.borrowers.find((b) => b.borrower_id === t.borrower_id);
        const div = (br && br.division) || 'Unassigned';
        if (!divCounts[div]) divCounts[div] = { returned: 0, open: 0 };
        if (t.status === 'Returned') divCounts[div].returned++;
        else divCounts[div].open++;
      });

      const eqCounts = {};
      db.transactions.forEach((t) => {
        eqCounts[t.equipment_no] = (eqCounts[t.equipment_no] || 0) + 1;
      });
      const topEquipment = Object.keys(eqCounts).map((no) => {
        const eq = db.equipment.find((e) => e.equipment_no === no);
        return {
          equipment_no: no,
          label: `${eq ? eq.description : no} (${no})`,
          count: eqCounts[no],
        };
      });

      return {
        kpis: {
          totalEquipment: db.equipment.length,
          available,
          borrowed,
          overdue: overdueCount,
          borrowsThisMonth: db.transactions.length,
          avgLoanDays: 3.2,
          onTimeRate: 84,
        },
        charts: {
          status: [available, Math.max(0, borrowed - overdueCount), overdueCount],
          timeline: {
            labels: ['2026-09', '2026-10', '2026-11', '2026-12'],
            values: [4, 7, 5, db.transactions.length + 3],
          },
          topEquipment,
          divisions: divCounts,
        },
        insights: [
          {
            title: 'Overdue Concentration',
            type: overdueCount ? 'warning' : 'success',
            text: overdueCount
              ? `${overdueCount} item(s) are currently past due and ready for reminder dispatch.`
              : 'All borrowed items are within their return schedule.',
          },
          {
            title: 'Underutilized Inventory',
            type: 'info',
            text: `${available} item(s) are currently Available for checkout.`,
          },
        ],
      };
    }

    case 'getAiInsights': {
      const dash = await demoApiCall('getDashboard');
      return { source: 'rule_based', narrative: null, insights: dash.insights };
    }

    case 'sendReminderNow':
    case 'runRemindersNow':
      return { sent: true, date: todayOffset(0), sentCount: 1 };

    case 'updateSettings':
      Object.assign(db.settings, payload);
      saveDb(db);
      return { updated: true };

    default:
      return {};
  }
}
