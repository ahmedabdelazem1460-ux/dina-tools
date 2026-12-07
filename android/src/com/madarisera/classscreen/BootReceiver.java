package com.madarisera.classscreen;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** تشغيل الشاشة تلقائياً مع تشغيل الجهاز. */
public class BootReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context c, Intent intent) {
    if (c.getSharedPreferences(MainActivity.PREFS, 0).getString(MainActivity.KEY, null) == null) return;
    KeepAlive.start(c);
    try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
  }
}
