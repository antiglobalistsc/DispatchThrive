import type { UserSubscription } from "@shared/schema";

export function isSubscriptionError(error: Error): boolean {
  return /^403: .*subscription_required/.test(error.message);
}

export function handleSubscriptionError() {
  window.location.href = '/subscription';
}

export function isSubscriptionActive(subscription: UserSubscription): boolean {
  if (subscription.status !== 'active') return false;
  
  if (subscription.currentPeriodEnd) {
    return new Date(subscription.currentPeriodEnd) > new Date();
  }
  
  return true;
}

export function hasActiveSubscription(subscriptions: UserSubscription[], type: string): boolean {
  return subscriptions.some(sub => 
    (sub.subscriptionType === type || sub.subscriptionType === 'both') && 
    isSubscriptionActive(sub)
  );
}

export function getSubscriptionStatus(subscriptions: UserSubscription[]) {
  return {
    hasDispatchAccess: hasActiveSubscription(subscriptions, 'operations'),
    hasCRMAccess: hasActiveSubscription(subscriptions, 'crm'),
  };
}