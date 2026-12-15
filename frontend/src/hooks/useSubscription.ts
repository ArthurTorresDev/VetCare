import { useState, useCallback } from 'react';
import type {
  ClinicFeature,
  ClinicLimits,
  ClinicPlan,
  ReminderSettings,
  SubscriptionSnapshot,
} from '@vetcare/shared';
import * as subscriptionService from '../services/subscription.service';

export function useSubscription() {
  const [subscription, setSubscription] = useState<SubscriptionSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    try {
      const data = await subscriptionService.fetchSubscription();
      setSubscription(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const hasFeature = useCallback(
    (feature: ClinicFeature): boolean => {
      if (!subscription) return feature === 'PUBLIC_BOOKING' || feature === 'CALENDAR_BASIC';
      return subscription.features.includes(feature);
    },
    [subscription],
  );

  const isAtLimit = useCallback(
    (resource: keyof ClinicLimits): boolean => {
      if (!subscription) return false;
      if (resource === 'petsPerTutor') return false;
      return subscription.usage[resource] >= subscription.limits[resource];
    },
    [subscription],
  );

  const changePlan = useCallback(async (plan: ClinicPlan) => {
    const updated = await subscriptionService.changeSubscriptionPlan(plan);
    setSubscription(updated);
    return updated;
  }, []);

  const saveReminderSettings = useCallback(async (settings: Partial<ReminderSettings>) => {
    const updated = await subscriptionService.updateReminderSettings(settings);
    setSubscription((prev) => (prev ? { ...prev, reminderSettings: updated } : prev));
    return updated;
  }, []);

  const setEarlyAccessFlag = useCallback(async (flag: string, enabled: boolean) => {
    const res = await subscriptionService.toggleEarlyAccessFlag(flag, enabled);
    setSubscription((prev) =>
      prev ? { ...prev, earlyAccessFlags: res.earlyAccessFlags } : prev,
    );
    return res.earlyAccessFlags;
  }, []);

  return {
    subscription,
    loading,
    loadSubscription,
    hasFeature,
    isAtLimit,
    changePlan,
    saveReminderSettings,
    setEarlyAccessFlag,
  };
}
