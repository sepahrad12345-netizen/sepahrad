package ir.neginshahr.game;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * پوسته‌ی بازی. فایل‌ها داخل برنامه‌اند؛ هر فایلی که روی سرور عوض شده باشد از سرور گرفته می‌شود،
 * پس بازی بدون نصب دوباره به‌روز می‌شود. اگر سرور در دسترس نباشد همه‌چیز از خود برنامه می‌آید.
 */
public class Main extends Activity {
  static final String HOST = "5-61-29-53.sslip.io", HOME = "https://" + HOST + "/play.html";
  private FrameLayout box;
  private WebView web;
  private PermissionRequest ask;
  private long back;
  private Map<String, String> mine = new HashMap<String, String>();
  private volatile Map<String, String> live = null; // فهرست سرور؛ null یعنی سرور جواب نداده

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams a = w.getAttributes(); a.getClass().getField("layoutInDisplayCutoutMode").setInt(a, 1); w.setAttributes(a); } catch (Exception e) { /* گوشی بدون بریدگی */ }
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    try { mine = map(new String(all(getAssets().open("www/app/files.json")), "UTF-8")); } catch (Exception e) { mine = new HashMap<String, String>(); }
    box = new FrameLayout(this);
    box.setBackgroundColor(0xff0a0a0a);
    setContentView(box);
    start();
  }

  private void start() {
    web = new WebView(this);
    web.setBackgroundColor(0xff0a0a0a);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    web.setLongClickable(false);
    web.setHapticFeedbackEnabled(false);
    box.addView(web, new FrameLayout.LayoutParams(-1, -1));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setSupportZoom(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " NeginApp/1");
    CookieManager.getInstance().setAcceptCookie(true);
    web.setWebViewClient(new Client());
    web.setWebChromeClient(new Chrome());
    web.loadUrl(HOME);
    immersive();
    web.requestFocus();
  }

  private void immersive() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  private static byte[] all(InputStream in) throws IOException {
    try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray(); } finally { in.close(); }
  }

  private static Map<String, String> map(String json) throws Exception {
    JSONObject j = new JSONObject(json); Map<String, String> m = new HashMap<String, String>();
    for (java.util.Iterator<String> i = j.keys(); i.hasNext();) { String k = i.next(); m.put(k, j.getString(k)); }
    return m;
  }

  private static byte[] get(String path) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL("https://" + HOST + path).openConnection();
    c.setConnectTimeout(5000); c.setReadTimeout(8000); c.setUseCaches(false); c.setRequestProperty("Cache-Control", "no-cache");
    try { if (c.getResponseCode() != 200) throw new IOException("http " + c.getResponseCode()); return all(c.getInputStream()); } finally { c.disconnect(); }
  }

  private void refresh() { try { live = map(new String(get("/app/files.json"), "UTF-8")); } catch (Exception e) { live = null; } }

  private static String mime(String p) {
    String e = p.substring(p.lastIndexOf('.') + 1);
    if (e.equals("html")) return "text/html";
    if (e.equals("js")) return "text/javascript";
    if (e.equals("json")) return "application/json";
    if (e.equals("webp")) return "image/webp";
    if (e.equals("png")) return "image/png";
    if (e.equals("woff2")) return "font/woff2";
    if (e.equals("wasm")) return "application/wasm";
    if (e.equals("glb")) return "model/gltf-binary";
    if (e.equals("mp3")) return "audio/mpeg";
    if (e.equals("txt")) return "text/plain";
    return "application/octet-stream";
  }

  private static WebResourceResponse reply(String path, InputStream in, int size) {
    String m = mime(path); Map<String, String> h = new HashMap<String, String>();
    h.put("Cache-Control", "no-store");
    h.put("Access-Control-Allow-Origin", "https://" + HOST);
    if (size >= 0) h.put("Content-Length", String.valueOf(size));
    return new WebResourceResponse(m, m.startsWith("text/") || m.endsWith("json") ? "utf-8" : null, 200, "OK", h, in);
  }

  private final class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!"GET".equals(r.getMethod()) || !HOST.equals(u.getHost()) || u.getPath() == null) return null;
      String p = u.getPath().substring(1);
      if (p.isEmpty()) p = "play.html";
      if (r.isForMainFrame()) refresh();
      if (p.equals("build.json")) { // خود بازی با این می‌فهمد نسخه‌ی تازه آمده؛ فهرست ما هم همان لحظه تازه می‌شود
        try { byte[] b = get("/build.json"); refresh(); return reply(p, new ByteArrayInputStream(b), b.length); } catch (Exception e) { return null; }
      }
      String h = mine.get(p); Map<String, String> l = live;
      if (h == null || l != null && !h.equals(l.get(p))) return null;
      try { InputStream in = getAssets().open("www/" + p, AssetManager.ACCESS_STREAMING); return reply(p, in, in.available()); } catch (IOException e) { return null; }
    }

    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (HOST.equals(u.getHost()) && ("/".equals(u.getPath()) || "/play.html".equals(u.getPath()))) return false;
      String s = u.getScheme();
      if ("https".equals(s) || "http".equals(s) || "mailto".equals(s) || "tel".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* مرورگری نصب نیست */ }
      return true;
    }

    // اگر گوشی موتور نمایش را به خاطر کمبود حافظه بست، بازی خودش دوباره بالا می‌آید
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v == web) { box.removeView(web); web.destroy(); start(); }
      return true;
    }
  }

  private final class Chrome extends WebChromeClient {
    @Override public void onPermissionRequest(final PermissionRequest r) {
      runOnUiThread(new Runnable() { @Override public void run() {
        boolean mic = false; for (String s : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(s)) mic = true;
        if (!mic || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE }); return; }
        if (ask != null) ask.deny();
        ask = r; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 1);
      } });
    }
    @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (ask == r) ask = null; }
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
    if (code != 1 || ask == null) return;
    PermissionRequest r = ask; ask = null;
    if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE }); else r.deny();
    immersive();
  }

  @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) immersive(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); immersive(); }
  @Override protected void onDestroy() { box.removeAllViews(); web.destroy(); super.onDestroy(); }

  // دکمه‌ی برگشت: پنجره‌ی باز را می‌بندد؛ دو بار پشت سر هم یعنی خروج
  @Override public void onBackPressed() {
    long n = System.currentTimeMillis();
    if (n - back < 2000) { moveTaskToBack(true); return; }
    back = n;
    web.evaluateJavascript("(function(){var d=[].slice.call(document.querySelectorAll('dialog[open]')).pop();if(d){var e=new Event('cancel',{cancelable:true});if(d.dispatchEvent(e))d.close();return 1}return 0})()", new android.webkit.ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) Toast.makeText(Main.this, "Baraye khorooj yek bar dige bezan", Toast.LENGTH_SHORT).show(); else back = 0; }
    });
  }
}
