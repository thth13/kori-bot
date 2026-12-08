import { button, view, type ActionContext, type View } from '../../services/types.js';
import { track } from '../analytics/events.js';

export async function setReminder(ctx: ActionContext, enabled: boolean): Promise<View> {
  ctx.user.mode = 'menu';
  const changed = ctx.user.settings.reminders !== enabled;
  ctx.user.settings.reminders = enabled;
  ctx.user.settings.reminderAsked = true;
  if (changed) await track(ctx, enabled ? 'reminder_enabled' : 'reminder_disabled');
  return view(enabled ? `Pengingat aktif setiap hari pukul ${ctx.user.settings.reminderTime} (${ctx.user.settings.timezone}). Kamu bisa mengubahnya di Pengaturan.` : 'Pengingat dinonaktifkan. Kamu bisa mengaktifkannya kembali kapan saja.', [[button('📚 Lanjut belajar', 'nav:learn')], [button('⚙️ Pengaturan', 'nav:settings')]], true);
}
