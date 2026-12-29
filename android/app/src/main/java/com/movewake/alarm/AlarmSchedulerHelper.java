package com.movewake.alarm;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public final class AlarmSchedulerHelper {
    public static final String EXTRA_ALARM_ID = "movewake_alarm_id";
    public static final String EXTRA_ALARM_LABEL = "movewake_alarm_label";
    public static final String EXTRA_ALARM_TIME = "movewake_alarm_time";

    private AlarmSchedulerHelper() {}

    public static int requestCodeForId(String alarmId) {
        return Math.abs(alarmId.hashCode());
    }

    public static boolean canScheduleExact(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return alarmManager.canScheduleExactAlarms();
        }
        return true;
    }

    public static void schedule(Context context, AlarmStore.StoredAlarm alarm) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        AlarmStore.save(context, alarm);

        Intent receiverIntent = new Intent(context, AlarmReceiver.class);
        receiverIntent.putExtra(EXTRA_ALARM_ID, alarm.id);
        receiverIntent.putExtra(EXTRA_ALARM_LABEL, alarm.label);
        receiverIntent.putExtra(EXTRA_ALARM_TIME, alarm.time);

        int requestCode = requestCodeForId(alarm.id);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent triggerPending = PendingIntent.getBroadcast(context, requestCode, receiverIntent, flags);

        Intent showIntent = new Intent(context, MainActivity.class);
        showIntent.putExtra(EXTRA_ALARM_ID, alarm.id);
        PendingIntent showPending = PendingIntent.getActivity(context, requestCode, showIntent, flags);

        if (canScheduleExact(context)) {
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(alarm.triggerAtMillis, showPending);
            alarmManager.setAlarmClock(clockInfo, triggerPending);
        } else {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarm.triggerAtMillis, triggerPending);
        }
    }

    public static void cancel(Context context, String alarmId) {
        AlarmStore.remove(context, alarmId);
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        Intent receiverIntent = new Intent(context, AlarmReceiver.class);
        int requestCode = requestCodeForId(alarmId);
        int flags = PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pending = PendingIntent.getBroadcast(context, requestCode, receiverIntent, flags);
        if (pending != null) {
            alarmManager.cancel(pending);
            pending.cancel();
        }
    }
}
