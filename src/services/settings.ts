import { IANAZone } from 'luxon';
import { dailyGoalButtons, isDailyGoalOption } from './daily-goal.js';
import { button, view, type ActionContext, type View } from './types.js';

export function settingsView(ctx: ActionContext): View {
  ctx.user.mode = 'menu';
  const settings = ctx.user.settings;
  return view(`⚙️ Pengaturan\n\nTarget: ${ctx.user.dailyMinutes} menit/hari\nPengingat: ${settings.reminders ? 'aktif' : 'nonaktif'}\nWaktu: ${settings.reminderTime}\nZona: ${settings.timezone}\nBantuan romanisasi awal: ${settings.romanization ? 'aktif' : 'nonaktif'}`, [
    [button(settings.reminders ? 'Matikan pengingat' : 'Aktifkan pengingat', settings.reminders ? 'reminder:off' : 'reminder:on')],
    [button('Ubah jam pengingat', 'setting:time'), button('Ubah zona waktu', 'setting:zone')],
    [button('Ubah target harian', 'setting:goal')],
    [button(settings.romanization ? 'Matikan romanisasi' : 'Aktifkan romanisasi', 'setting:romanization')],
    [button('Hapus riwayat percakapan AI', 'setting:clearai')],
    [button('🏠 Menu utama', 'nav:home')],
  ], true);
}
export async function settingAction(ctx: ActionContext, action: string, value?: string): Promise<View> {
  ctx.user.mode = 'menu';
  if (action === 'time') { ctx.user.mode = 'setting:time'; return view('Ketik jam pengingat dalam format 24 jam, misalnya 19:00.', [[button('Batal', 'nav:settings')]]); }
  if (action === 'zone') { ctx.user.mode = 'setting:zone'; return view('Pilih zona waktu, atau ketik nama zona IANA, misalnya Asia/Jakarta. Zona dapat diubah sekali dalam 24 jam.', [
    [button('WIB · Jakarta', 'zone:Asia/Jakarta')], [button('WITA · Makassar', 'zone:Asia/Makassar')], [button('WIT · Jayapura', 'zone:Asia/Jayapura')], [button('Korea · Seoul', 'zone:Asia/Seoul')], [button('Batal', 'nav:settings')],
  ]); }
  if (action === 'goal') return view('Pilih target belajar harian.', dailyGoalButtons('setting:minutes'));
  if (action === 'minutes' && value && isDailyGoalOption(value)) ctx.user.dailyMinutes = Number(value);
  if (action === 'romanization') ctx.user.settings.romanization = !ctx.user.settings.romanization;
  if (action === 'clearai') {
    await ctx.tx.aiConversations.deleteMany({ userId: ctx.user._id }, ctx.tx.options);
    await ctx.tx.aiRequests.updateMany({ userId: ctx.user._id, status: { $in: ['DONE', 'FAILED'] } }, { $set: { payload: {}, result: 'Riwayat percakapan ini sudah dihapus.' } }, ctx.tx.options);
    return view('Riwayat percakapan AI di Kori sudah dihapus. Catatan jumlah pesan dan token tetap disimpan untuk batas penggunaan.', [[button('Kembali ke pengaturan', 'nav:settings')]]);
  }
  return settingsView(ctx);
}

export function setTimezone(ctx: ActionContext, value: string): View {
  if (value.length > 80 || !IANAZone.isValidZone(value)) return view('Zona waktu belum dikenali. Contoh yang benar: Asia/Jakarta.', [[button('Pilih zona waktu', 'setting:zone')]]);
  if (ctx.user.settings.timezone !== value && ctx.user.lastTimezoneChangeAt && ctx.now.getTime() - ctx.user.lastTimezoneChangeAt.getTime() < 86400000) return view('Zona waktu baru bisa diubah lagi 24 jam setelah perubahan terakhir.', [[button('Kembali', 'nav:settings')]]);
  if (ctx.user.settings.timezone !== value) {
    ctx.user.settings.timezone = value;
    ctx.user.lastTimezoneChangeAt = ctx.now;
  }
  return settingsView(ctx);
}
export function settingsInput(ctx: ActionContext, text: string): View {
  if (ctx.user.mode === 'setting:zone') return setTimezone(ctx, text.trim());
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text.trim())) return view('Gunakan format jam 24 jam, misalnya 07:30 atau 19:00.', [[button('Batal', 'nav:settings')]]);
  ctx.user.settings.reminderTime = text.trim();
  return settingsView(ctx);
}
