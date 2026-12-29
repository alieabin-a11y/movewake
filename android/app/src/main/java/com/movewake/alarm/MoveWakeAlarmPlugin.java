package com.movewake.alarm;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "MoveWakeAlarm")
public class MoveWakeAlarmPlugin extends Plugin {
    private static final int PERMISSION_REQUEST_CODE = 7092;
    private static volatile MoveWakeAlarmPlugin activeInstance;
    private static volatile String pendingAlarmId;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    public static void dispatchTriggeredAlarm(String alarmId) {
        if (alarmId == null || alarmId.isEmpty()) return;
        pendingAlarmId = alarmId;
        MoveWakeAlarmPlugin plugin = activeInstance;
        if (plugin != null) {
            JSObject payload = new JSObject();
            payload.put("alarmId", alarmId);
            plugin.notifyListeners("alarmTriggered", payload, true);
        }
    }

    @PluginMethod
    public void scheduleAlarm(PluginCall call) {
        String id = call.getString("id");
        Long triggerAtMillis = call.getLong("triggerAtMillis");
        String label = call.getString("label", "");
        String time = call.getString("time", "");

        if (id == null || id.isEmpty() || triggerAtMillis == null || triggerAtMillis <= 0L) {
            call.reject("Invalid alarm schedule parameters");
            return;
        }

        AlarmStore.StoredAlarm alarm = new AlarmStore.StoredAlarm(id, triggerAtMillis, label, time);
        AlarmSchedulerHelper.schedule(getContext(), alarm);

        JSObject ret = new JSObject();
        ret.put("scheduled", true);
        ret.put("exact", AlarmSchedulerHelper.canScheduleExact(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAlarm(PluginCall call) {
        String id = call.getString("id");
        if (id == null || id.isEmpty()) {
            call.reject("Missing alarm id");
            return;
        }
        AlarmSchedulerHelper.cancel(getContext(), id);
        call.resolve();
    }

    @PluginMethod
    public void stopRinging(PluginCall call) {
        pendingAlarmId = null;
        AlarmRingingService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getPendingTriggeredAlarm(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("alarmId", pendingAlarmId);
        pendingAlarmId = null;
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermissionsStatus(PluginCall call) {
        Context context = getContext();
        boolean exactAlarmGranted = AlarmSchedulerHelper.canScheduleExact(context);
        boolean cameraGranted =
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        boolean notificationGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED;

        JSObject ret = new JSObject();
        ret.put("exactAlarmGranted", exactAlarmGranted);
        ret.put("cameraGranted", cameraGranted);
        ret.put("notificationGranted", notificationGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestAppPermissions(PluginCall call) {
        List<String> needed = new ArrayList<>();
        Context context = getContext();

        if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.CAMERA);
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS);
        }

        if (!needed.isEmpty() && getActivity() != null) {
            ActivityCompat.requestPermissions(getActivity(), needed.toArray(new String[0]), PERMISSION_REQUEST_CODE);
        }
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }
}
