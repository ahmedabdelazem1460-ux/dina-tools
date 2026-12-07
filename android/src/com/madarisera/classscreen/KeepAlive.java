package com.madarisera.classscreen;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

/** خدمة تُبقي التطبيق حياً في الخلفية (إشعار ثابت صغير). */
public class KeepAlive extends Service {
  static void start(Context c) {
    Intent i = new Intent(c, KeepAlive.class);
    try {
      if (Build.VERSION.SDK_INT >= 26) Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
      else c.startService(i);
    } catch (Exception ignored) { }
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int id) {
    Notification.Builder b = new Notification.Builder(this).setSmallIcon(R.drawable.ic).setContentTitle("شاشة الفصل تعمل").setContentText("جاهزة لاستقبال النداء")
        .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), 0x04000000)).setOngoing(true);
    if (Build.VERSION.SDK_INT >= 26) {
      try {
        Class<?> ch = Class.forName("android.app.NotificationChannel");
        Object channel = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance("screen", "شاشة الفصل", 2);
        Object manager = getSystemService(NOTIFICATION_SERVICE);
        manager.getClass().getMethod("createNotificationChannel", ch).invoke(manager, channel);
        Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, "screen");
      } catch (Exception ignored) { }
    }
    startForeground(1, b.build());
    return START_STICKY;
  }

  @Override
  public IBinder onBind(Intent i) { return null; }
}
