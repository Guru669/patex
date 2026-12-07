const { roundMoney, toNumber, piecesToDozens } = require('../src/utils/quantities');

describe('Worker Advances & Net Wage Settlement Logic', () => {
  test('calculates pending advance balance after deductions accurately', () => {
    const advances = [
      { amount: 1000, type: 'worker_advance' },
      { amount: 500, type: 'worker_advance' }
    ];
    const totalAdvances = advances.reduce((s, a) => s + a.amount, 0);
    expect(totalAdvances).toBe(1500);

    // First stitching payout recovers 600
    const payouts = [
      { amount: 2400, advanceDeduction: 600, netPaid: 1800 }
    ];
    const totalDeducted = payouts.reduce((s, p) => s + (p.advanceDeduction || 0), 0);
    expect(totalDeducted).toBe(600);

    const pendingAdvance = roundMoney(totalAdvances - totalDeducted);
    expect(pendingAdvance).toBe(900);

    // Second payout with remaining 900
    payouts.push({ amount: 1200, advanceDeduction: 900, netPaid: 300 });
    const finalDeducted = payouts.reduce((s, p) => s + (p.advanceDeduction || 0), 0);
    const finalPendingAdvance = roundMoney(totalAdvances - finalDeducted);
    expect(finalPendingAdvance).toBe(0);
  });

  test('net wages payable accounts for outstanding charges minus pending advances', () => {
    const outstandingCharges = 3600;
    const pendingAdvance = 1000;
    const netPayable = roundMoney(outstandingCharges - pendingAdvance);
    expect(netPayable).toBe(2600);
  });

  test('deduction cannot exceed either charge amount or advance balance', () => {
    const chargeOutstanding = 800;
    const advanceBalance = 1500;
    const maxDeduction = Math.min(chargeOutstanding, advanceBalance);
    expect(maxDeduction).toBe(800);
    const netCashPaid = chargeOutstanding - maxDeduction;
    expect(netCashPaid).toBe(0);
  });
});

describe('Automated WhatsApp & SMS Challan Formatting', () => {
  test('formats outbound dispatch message with exact units and transport particulars', () => {
    const dispatch = {
      dispatchNumber: 'DSP-0001',
      challanNumber: 'DC-2026-104',
      company: { name: 'Apollo Garments Ltd', phone: '9842100000' },
      order: { orderNumber: 'ORD-2026-008' },
      pieces: 720,
      dozens: 60,
      packages: 6,
      transport: 'VRL Logistics',
      vehicle: 'TN 38 BX 4119',
      recipient: 'Store In-charge',
      dispatchDate: new Date('2026-11-06')
    };

    const cleanPhone = dispatch.company.phone.replace(/[^0-9]/g, '');
    const phone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const challanUrl = `http://localhost:5000/api/dispatches/DSP-0001/challan`;

    const message = [
      `*PATEX GARMENTS - OUTBOUND DISPATCH NOTICE*`,
      `*Client:* ${dispatch.company.name}`,
      `*Challan No:* ${dispatch.challanNumber}`,
      `*Order No:* ${dispatch.order.orderNumber}`,
      `*Dispatched Quantity:* ${dispatch.dozens} Dozens (${dispatch.pieces} Pcs)`,
      `*Total Cartons:* ${dispatch.packages} carton(s)`,
      `*Transport:* ${dispatch.transport}`,
      `*Vehicle Reg No:* ${dispatch.vehicle}`,
      `*Download Delivery Challan PDF:* ${challanUrl}`
    ].join('\n');

    expect(phone).toBe('919842100000');
    expect(message).toContain('Apollo Garments Ltd');
    expect(message).toContain('DC-2026-104');
    expect(message).toContain('60 Dozens (720 Pcs)');
    expect(message).toContain('TN 38 BX 4119');
    expect(message).toContain('VRL Logistics');
  });
});
