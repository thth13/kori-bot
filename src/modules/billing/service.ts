import { ObjectId } from 'mongodb';
import { required, transaction, type Database } from '../../database/client.js';
import { button, view } from '../../services/types.js';

export const WELCOME_CREDITS = 100;
export const TEXT_PRICE = 5;
export const packs = [
  { stars: 100, credits: 1000 },
  { stars: 250, credits: 2500 },
  { stars: 500, credits: 5000 },
] as const;

export function balanceView(balance: number, dailyLimit: number, insufficient = false) {
  const heading = insufficient ? 'Kreditmu belum cukup untuk satu balasan AI.' : '⭐ Saldo kredit Kori';
  const buttons = packs.map(pack => [button(`${pack.credits} kredit · ${pack.stars} ⭐`, `buy:${pack.stars}`)]);
  buttons.push([button('🏠 Menu utama', 'nav:home')]);
  return view([
    heading, `Saldo: ${balance} kredit.`,
    `Bonus awal sekali per akun: ${WELCOME_CREDITS} kredit. Setiap balasan AI memakai ${TEXT_PRICE} kredit, maksimal ${dailyLimit} balasan per hari. Pelajaran, kosakata, dan EPS-TOPIK gratis.`,
    'Kredit tidak kedaluwarsa. Dengan memilih paket, kamu menyetujui harga di bawah untuk satu kali pembelian. Konfirmasi pembayaran di Telegram. Bantuan: /paysupport.',
  ].join('\n\n'), buttons);
}

interface InvoiceDetails { currency: string; total_amount: number; invoice_payload: string }
export function invoicePack(owner: string, payment: InvoiceDetails) {
  const match = /^points:v1:(\d+):(\d+):([0-9a-f-]{36})$/.exec(payment.invoice_payload);
  if (!match || match[1] !== owner || payment.currency !== 'XTR') return;
  return packs.find(pack => String(pack.stars) === match[2] && pack.stars === payment.total_amount);
}

export async function recordPayment(db: Database, owner: string, payment: InvoiceDetails & {
  telegram_payment_charge_id: string; provider_payment_charge_id?: string;
}, refund: boolean) {
  const pack = invoicePack(owner, payment);
  if (!pack || !payment.telegram_payment_charge_id) throw new Error('Invalid Stars payment');
  return transaction(db, async tx => {
    const user = required(await tx.users.findOne({ telegramId: owner }, tx.options));
    const charge = { telegramPaymentChargeId: payment.telegram_payment_charge_id };
    const existing = await tx.payments.findOne(charge, tx.options);
    if (existing && (!existing.userId.equals(user._id) || existing.invoicePayload !== payment.invoice_payload || existing.amount !== pack.stars || existing.currency !== 'XTR')) throw new Error('Stars receipt mismatch');
    if (existing?.status === 'REFUNDED') return 'Pengembalian Stars sudah tercatat. Lihat saldo di /balance.';
    if (existing && !refund) return 'Pembayaran ini sudah tercatat. Lihat saldo di /balance.';
    if (existing) {
      await tx.payments.updateOne(charge, { $set: { status: 'REFUNDED' } }, tx.options);
    } else {
      await tx.payments.insertOne({ _id: new ObjectId(), ...charge, userId: user._id,
        providerPaymentChargeId: payment.provider_payment_charge_id || null, invoicePayload: payment.invoice_payload,
        currency: 'XTR', amount: pack.stars, credits: pack.credits, status: refund ? 'REFUNDED' : 'PAID', createdAt: new Date() }, tx.options);
    }
    // A refund can arrive first. Keep its receipt to suppress a delayed success.
    const delta = refund ? (existing ? -(existing.credits ?? pack.credits) : 0) : pack.credits;
    const balance = (user.credits ?? WELCOME_CREDITS) + delta;
    await tx.users.updateOne({ _id: user._id }, { $set: { credits: balance } }, tx.options);
    return refund ? `Pengembalian ${pack.stars} Stars tercatat. Saldo: ${balance} kredit.` : `Pembayaran diterima! +${pack.credits} kredit. Saldo: ${balance} kredit.`;
  });
}
