package com.madarisera.classscreen;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;

/** شاشة الفصل: تعرض رابط الفصل، وتبقى تعمل خلف الدرس، وتظهر فوقه عند النداء. */
public class MainActivity extends Activity {
  static final String PREFS = "screen", KEY = "url";
  private WebView web;
  private TextToSpeech tts;
  private boolean ttsReady, visible, broughtForward, asked;
  private final Handler handler = new Handler();

  private final Runnable poll = new Runnable() {
    public void run() {
      if (!visible && web != null) web.evaluateJavascript("window.dinaPoll&&window.dinaPoll()", null);
      handler.postDelayed(this, 5000);
    }
  };

  static boolean allowed(String link) {
    if (link == null) return false;
    Uri u = Uri.parse(link);
    String h = u.getHost(), p = u.getPath();
    if (!"https".equals(u.getScheme()) || h == null || p == null) return false;
    boolean host = h.equals("madarisera.com") || h.endsWith(".madarisera.com") || h.equals("ahmedabdelazem1460-ux.github.io");
    return host && (p.endsWith("/call") || p.endsWith("/call.html"));
  }

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setBackgroundColor(0xFF082B5A);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView v, String url) { return !allowed(url); }
      @Override
      public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (!r.isForMainFrame()) return;
        message("تعذّر الاتصال بالإنترنت — تُعاد المحاولة تلقائياً", false);
        handler.postDelayed(new Runnable() { public void run() { open(); } }, 10000);
      }
    });
    web.addJavascriptInterface(new Bridge(), "DinaApp");
    setContentView(web);
    tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
      public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) ttsReady = tts.setLanguage(new Locale("ar", "SA")) >= 0;
      }
    });
    KeepAlive.start(this);
    take(getIntent());
    open();
    handler.postDelayed(poll, 5000);
  }

  private void take(Intent i) {
    Uri d = i == null ? null : i.getData();
    if (d == null || !"dinacall".equals(d.getScheme())) return;
    save(d.getQueryParameter("u"));
  }

  private boolean save(String link) {
    if (!allowed(link)) return false;
    getSharedPreferences(PREFS, 0).edit().putString(KEY, link).apply();
    return true;
  }

  private void open() {
    String link = getSharedPreferences(PREFS, 0).getString(KEY, null);
    if (link != null) web.loadUrl(link);
    else message("ألصق رابط شاشة هذا الفصل", true);
  }

  private void message(String text, boolean form) {
    String html = "<html dir='rtl'><meta name='viewport' content='width=device-width,initial-scale=1'><body style='margin:0;min-height:100vh;display:grid;place-items:center;background:#082B5A;color:#fff;font-family:sans-serif;text-align:center'><div style='padding:24px;width:min(560px,90vw)'><h1>شاشة الفصل</h1><p style='font-size:20px'>" + text + "</p>"
        + (form ? "<input id='u' dir='ltr' aria-label='الرابط' style='width:100%;box-sizing:border-box;padding:16px;font-size:16px;border-radius:12px;border:0'><button onclick=\"if(!DinaApp.setUrl(document.getElementById('u').value.trim()))document.getElementById('e').textContent='الرابط غير صحيح'\" style='margin-top:14px;padding:14px 40px;font-size:20px;border:0;border-radius:14px;background:#2E8B57;color:#fff'>حفظ وتشغيل</button><p id='e' style='color:#ffd1d1'></p>" : "")
        + "</div></body></html>";
    web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
  }

  @Override
  protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (i.getData() != null) { take(i); open(); }
  }

  @Override
  protected void onResume() {
    super.onResume();
    visible = true;
    immersive();
    if (!asked) { asked = true; if (!Settings.canDrawOverlays(this) || !unrestricted()) setup(); }
  }

  // لا نستدعي web.onPause حتى تبقى الشاشة تستقبل النداء وهي في الخلفية
  @Override
  protected void onPause() { super.onPause(); visible = false; }

  @Override
  public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

  private void immersive() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }

  @Override
  public void onBackPressed() { moveTaskToBack(true); }

  @Override
  protected void onDestroy() { handler.removeCallbacksAndMessages(null); if (tts != null) tts.shutdown(); super.onDestroy(); }

  private boolean unrestricted() {
    PowerManager p = (PowerManager) getSystemService(POWER_SERVICE);
    return p.isIgnoringBatteryOptimizations(getPackageName());
  }

  private void setup() {
    final boolean overlay = Settings.canDrawOverlays(this), battery = unrestricted();
    AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("صلاحيات العمل الدائم")
        .setMessage((overlay ? "✅" : "⚠️") + " الظهور فوق التطبيقات (ليظهر النداء فوق الدرس)\n" + (battery ? "✅" : "⚠️") + " العمل في الخلفية دون قيود البطارية")
        .setNegativeButton("إغلاق", null);
    if (!overlay) b.setPositiveButton("السماح بالظهور", new DialogInterface.OnClickListener() {
      public void onClick(DialogInterface d, int w) { go(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); }
    });
    if (!battery) b.setNeutralButton("السماح بالخلفية", new DialogInterface.OnClickListener() {
      public void onClick(DialogInterface d, int w) { go(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
    });
    b.show();
  }

  private void go(Intent i) {
    asked = false; // أعد الفحص عند العودة
    try { startActivity(i); } catch (Exception e) { asked = true; try { startActivity(new Intent(Settings.ACTION_SETTINGS)); } catch (Exception ignored) { } }
  }

  class Bridge {
    @JavascriptInterface
    public boolean setUrl(final String link) {
      if (!save(link)) return false;
      handler.post(new Runnable() { public void run() { open(); } });
      return true;
    }

    /** نداء جديد: أظهر الشاشة فوق ما يعرضه المعلم. */
    @JavascriptInterface
    public void alert() {
      handler.post(new Runnable() {
        public void run() {
          if (visible) return;
          broughtForward = true;
          startActivity(new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
        }
      });
    }

    /** انتهت النداءات: أعد المعلم إلى ما كان يعرضه. */
    @JavascriptInterface
    public void calm() {
      handler.post(new Runnable() {
        public void run() { if (broughtForward) { broughtForward = false; moveTaskToBack(true); } }
      });
    }

    @JavascriptInterface
    public void speak(String text) {
      if (ttsReady) tts.speak(text, TextToSpeech.QUEUE_ADD, null, "c" + System.nanoTime());
    }

    @JavascriptInterface
    public void permissions() {
      handler.post(new Runnable() { public void run() { setup(); } });
    }
  }
}
