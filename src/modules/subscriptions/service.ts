export type SubscriptionRecord = { status: string; planId: string; startsAt: Date | null; expiresAt: Date | null };
export function entitlements(subscription: SubscriptionRecord | null, enabled: boolean, now = new Date()) {
  const premium = Boolean(enabled && subscription?.status === 'ACTIVE' && subscription.planId !== 'free' && subscription.startsAt && subscription.startsAt <= now && subscription.expiresAt && subscription.expiresAt > now);
  return { beginnerCurriculum: true, vocabularyReview: true, examPractice: true, premium };
}
