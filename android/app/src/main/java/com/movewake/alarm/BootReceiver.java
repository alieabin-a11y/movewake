package com.movewake.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.List;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_LOCKED_BOOT_COMPLETED.equals(action)) {
            return;
        }

        long now = System.currentTimeMillis();
        List<AlarmStore.StoredAlarm> savedAlarms = AlarmStore.loadAll(context);
        for (AlarmStore.StoredAlarm alarm : savedAlarms) {
            if (alarm.triggerAtMillis > now) {
                AlarmSchedulerHelper.schedule(context, alarm);
            } else {
                AlarmStore.remove(context, alarm.id);
            }
        }
    }
}
