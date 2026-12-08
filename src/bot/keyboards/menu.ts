import { Keyboard } from 'grammy';

export const menuLabels = {
  balance: '⭐ Saldo kredit', learn: '📚 Belajar Hari Ini', review: '🧠 Latihan Kosakata', ai: '💬 Latihan dengan AI',
  progress: '📊 Progres Saya', exam: '📝 Latihan EPS-TOPIK', settings: '⚙️ Pengaturan',
} as const;
export const mainKeyboard = new Keyboard()
  .text(menuLabels.learn).text(menuLabels.review).row()
  .text(menuLabels.ai).text(menuLabels.progress).row()
  .text(menuLabels.exam).text(menuLabels.settings).row().text(menuLabels.balance).resized().persistent();
