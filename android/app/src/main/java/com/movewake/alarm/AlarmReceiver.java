package com.movewake.alarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;
import androidx.core.content.ContextCompat;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String alarmId = intent.getStringExtra(AlarmSchedulerHelper.EXTRA_ALARM_ID);
        String label = intent.getStringExtra(AlarmSchedulerHelper.EXTRA_ALARM_LABEL);
        String time = intent.getStringExtra(AlarmSchedulerHelper.EXTRA_ALARM_TIME);

        PowerManager powerManager = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (powerManager != null) {
            PowerManager.WakeLock wakeLock = powerManager.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "movewake:alarm_receiver_wakelock"
            );
            wakeLock.acquire(15_000L);
        }

        if (alarmId != null && !alarmId.isEmpty()) {
            AlarmStore.remove(context, alarmId);
        }

        Intent serviceIntent = new Intent(context, AlarmRingingService.class);
        serviceIntent.putExtra(AlarmSchedulerHelper.EXTRA_ALARM_ID, alarmId);
        serviceIntent.putExtra(AlarmSchedulerHelper.EXTRA_ALARM_LABEL, label);
        serviceIntent.putExtra(AlarmSchedulerHelper.EXTRA_ALARM_TIME, time);
        ContextCompat.startForegroundService(context, serviceIntent);

        Intent activityIntent = new Intent(context, MainActivity.class);
        activityIntent.putExtra(AlarmSchedulerHelper.EXTRA_ALARM_ID, alarmId);
        activityIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        try {
            context.startActivity(activityIntent);
        } catch (Exception ignored) {
            // Foreground service full-screen intent notification handles restricted background starts.
        }
    }
}
