import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { invoicePack, recordPayment } from '../src/modules/billing/service.js';
import { harness, textOf } from './support/harness.js';

const receipt = () => ({
  currency: 'XTR', total_amount: 100, invoice_payload: `points:v1:42:100:${randomUUID()}`,
  telegram_payment_charge_id: randomUUID(),
});

it('grants the welcome balance once and gates the 21st AI reply across days', async () => {
  const h = harness();
  await h.onboard();
  await h.click('ai:food');
  for (let i = 0; i < 20; i++) expect((await h.send('안녕')).aiRequestId).toBeDefined();
  h.setNow(new Date('2026-10-23T03:00:00Z'));
  await h.send('/start');
  await h.click('ai:food');
  expect(textOf(await h.send('안녕'))).toContain('belum cukup');
  expect(h.user().credits).toBe(0);
  await recordPayment(h.db, '42', receipt(), false);
  expect((await h.send('안녕')).aiRequestId).toBeDefined();
  expect(h.user().credits).toBe(995);
});

it('validates checkout and applies charge and refund updates exactly once', async () => {
  const h = harness();
  await h.send('/balance');
  const payment = receipt();
  expect(invoicePack('42', payment)?.credits).toBe(1000);
  expect(invoicePack('43', payment)).toBeUndefined();
  expect(invoicePack('42', { ...payment, currency: 'USD' })).toBeUndefined();
  expect(invoicePack('42', { ...payment, total_amount: 1 })).toBeUndefined();
  for (const refund of [false, false, true, true, false]) {
    await recordPayment(h.db, '42', payment, refund);
    if (refund) expect(h.user().credits).toBe(100);
  }
  const refundedFirst = receipt();
  await recordPayment(h.db, '42', refundedFirst, true);
  await recordPayment(h.db, '42', refundedFirst, false);
  expect(h.user().credits).toBe(100);
  expect(h.records('payments')).toHaveLength(2);
});
