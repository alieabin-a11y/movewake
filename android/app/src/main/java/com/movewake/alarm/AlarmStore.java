package com.movewake.alarm;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public final class AlarmStore {
    private static final String PREFS_NAME = "movewake_native_alarms";
    private static final String KEY_ALARMS = "scheduled_alarms_v1";

    public static final class StoredAlarm {
        public final String id;
        public final long triggerAtMillis;
        public final String label;
        public final String time;

        public StoredAlarm(String id, long triggerAtMillis, String label, String time) {
            this.id = id;
            this.triggerAtMillis = triggerAtMillis;
            this.label = label;
            this.time = time;
        }
    }

    private AlarmStore() {}

    public static synchronized void save(Context context, StoredAlarm alarm) {
        List<StoredAlarm> all = loadAll(context);
        List<StoredAlarm> updated = new ArrayList<>();
        for (StoredAlarm item : all) {
            if (!item.id.equals(alarm.id)) {
                updated.add(item);
            }
        }
        updated.add(alarm);
        persist(context, updated);
    }

    public static synchronized void remove(Context context, String id) {
        List<StoredAlarm> all = loadAll(context);
        List<StoredAlarm> updated = new ArrayList<>();
        for (StoredAlarm item : all) {
            if (!item.id.equals(id)) {
                updated.add(item);
            }
        }
        persist(context, updated);
    }

    public static synchronized List<StoredAlarm> loadAll(Context context) {
        List<StoredAlarm> result = new ArrayList<>();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_ALARMS, "[]");
        try {
            JSONArray array = new JSONArray(raw);
            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.getJSONObject(i);
                String id = obj.optString("id", "");
                long triggerAtMillis = obj.optLong("triggerAtMillis", 0L);
                String label = obj.optString("label", "");
                String time = obj.optString("time", "");
                if (!id.isEmpty() && triggerAtMillis > 0L) {
                    result.add(new StoredAlarm(id, triggerAtMillis, label, time));
                }
            }
        } catch (Exception ignored) {
            // Return empty list if persisted preferences are unreadable.
        }
        return result;
    }

    private static void persist(Context context, List<StoredAlarm> alarms) {
        JSONArray array = new JSONArray();
        for (StoredAlarm item : alarms) {
            try {
                JSONObject obj = new JSONObject();
                obj.put("id", item.id);
                obj.put("triggerAtMillis", item.triggerAtMillis);
                obj.put("label", item.label);
                obj.put("time", item.time);
                array.put(obj);
            } catch (Exception ignored) {
                // Skip invalid entry.
            }
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_ALARMS, array.toString()).apply();
    }
}
