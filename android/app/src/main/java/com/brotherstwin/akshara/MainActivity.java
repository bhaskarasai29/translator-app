/*
 * Akshara — Telugu Font Studio (Android)
 * Copyright (c) 2026 brotherstwin. All rights reserved.
 *
 * A full-screen WebView that runs the bundled web app (assets/www) offline.
 * Pages are served from https://appassets.androidplatform.net/ so storage, fetch() and
 * Google Fonts work like on the website. Links to other sites open in the phone's browser.
 * Images and font files are saved to Downloads/Akshara through a small JavaScript bridge.
 * Ads and the "Remove ads" purchase live in Monetization.java.
 */
package com.brotherstwin.akshara;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    static final String HOST = "appassets.androidplatform.net";
    static final String START_URL = "https://" + HOST + "/index.html";

    private WebView web;
    private FrameLayout root;
    private Monetization money;

    // a save that is waiting for the storage permission (Android 7–9 only)
    private File pendingFile;
    private String pendingName;

    // photo / video picker for the Photo & Video tab
    private static final int REQ_PICK = 42;
    private ValueCallback<Uri[]> pickCallback;

    // big files (videos) arrive from the page in pieces: id -> temp file
    private final Map<String, File> parts = new HashMap<>();
    private int nextPart = 1;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0F0C1D"));
        // page on top, ad banner (when shown) underneath
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        FrameLayout adContainer = new FrameLayout(this);
        adContainer.setVisibility(View.GONE);
        column.addView(adContainer, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root = new FrameLayout(this);
        root.addView(column, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        applySystemBars(Color.parseColor("#0F0C1D"), false);
        keepClearOfSystemBars();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);

        web.addJavascriptInterface(new Bridge(), "AksharaAndroid");
        web.setWebChromeClient(new WebChromeClient() {
            // <input type="file"> in the page: open the phone's photo / video picker
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pickCallback != null) pickCallback.onReceiveValue(null);
                pickCallback = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                pick.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
                try {
                    startActivityForResult(Intent.createChooser(pick, "Choose a photo or video"), REQ_PICK);
                } catch (ActivityNotFoundException e) {
                    pickCallback = null;
                    toast("No app found to pick photos or videos");
                    return false;
                }
                return true;
            }
        });
        web.setWebViewClient(new AppClient());

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(START_URL);
        }

        money = new Monetization(this, adContainer, json -> web.evaluateJavascript(
                "window.aksharaAndroidState && window.aksharaAndroidState(" + JSONObject.quote(json) + ")", null));
        money.start();
    }

    @Override
    protected void onPause() {
        if (money != null) money.pause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (money != null) money.resume();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (money != null) money.destroy();
        if (web != null) {
            web.destroy();
        }
        super.onDestroy();
    }

    /* ------------------------------------------------------------------ status bar / navigation bar */

    /**
     * Android 15+ always draws apps edge to edge (under the status and navigation bars).
     * Pad the page by the bars' size, and by the keyboard while it is open, so nothing hides
     * under the clock or the keyboard. Older versions already lay the app out between the bars.
     */
    private void keepClearOfSystemBars() {
        if (Build.VERSION.SDK_INT < 35) return;
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsets.CONSUMED;
        });
        root.requestApplyInsets();
    }

    /** Colour behind the status / navigation bars and whether their icons should be dark. */
    @SuppressWarnings("deprecation")
    private void applySystemBars(int color, boolean lightBackground) {
        root.setBackgroundColor(color);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT < 35) {
            w.setStatusBarColor(color);
            w.setNavigationBarColor(color);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(lightBackground ? mask : 0, mask);
            }
        } else {
            View d = w.getDecorView();
            int f = d.getSystemUiVisibility();
            f = lightBackground ? (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            if (Build.VERSION.SDK_INT >= 26) {
                f = lightBackground ? (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            }
            d.setSystemUiVisibility(f);
        }
    }

    /* ------------------------------------------------------------------ serving the bundled app */

    private class AppClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) {
                return null;                        // fonts, translation, etc. go to the network
            }
            String path = url.getPath();
            if (path == null || path.equals("/") || path.isEmpty()) {
                path = "/index.html";
            }
            if (path.contains("..")) {
                return notFound();
            }
            try {
                InputStream in = getAssets().open("www" + path);
                WebResourceResponse r = new WebResourceResponse(mimeFor(path), encodingFor(path), in);
                Map<String, String> headers = new HashMap<>();
                headers.put("Access-Control-Allow-Origin", "*");
                headers.put("Cache-Control", "no-cache");
                r.setResponseHeaders(headers);
                return r;
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) {
                return false;
            }
            openExternal(url);                      // other sites open in the phone's browser
            return true;
        }
    }

    private WebResourceResponse notFound() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8",
                new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String mimeFor(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static String encodingFor(String path) {
        String m = mimeFor(path);
        return m.startsWith("text/") || m.contains("javascript") || m.contains("json") || m.contains("svg") ? "utf-8" : null;
    }

    private void openExternal(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            toast("No app can open this link");
        }
    }

    /* ------------------------------------------------------------------ JavaScript bridge */

    private class Bridge {
        @JavascriptInterface
        public boolean isApp() {
            return true;
        }

        /** Ads / purchase state as JSON: adFree, ads, price, privacyOptions, version. */
        @JavascriptInterface
        public String getState() {
            return money != null ? money.stateJson() : "{}";
        }

        @JavascriptInterface
        public void buyRemoveAds() {
            runOnUiThread(() -> { if (money != null) money.buy(); });
        }

        @JavascriptInterface
        public void showPrivacyOptions() {
            runOnUiThread(() -> { if (money != null) money.showPrivacyOptions(); });
        }

        /** The web app calls this after a successful save (used to pace full-screen ads). */
        @JavascriptInterface
        public void onDownload() {
            runOnUiThread(() -> { if (money != null) money.onDownload(); });
        }

        /** Save a file (base64) to Downloads/Akshara. */
        @JavascriptInterface
        public void saveFile(String base64, String fileName, String mime) {
            String id = beginFile(fileName, mime);
            if (id.isEmpty() || !appendFile(id, base64)) {
                toastOnUi("Couldn't save the file");
                return;
            }
            finishFile(id);
        }

        /* Big files (videos): beginFile → appendFile (base64 pieces, in order) → finishFile. */
        private final Map<String, String[]> meta = new HashMap<>();

        @JavascriptInterface
        public synchronized String beginFile(String fileName, String mime) {
            try {
                File tmp = File.createTempFile("akshara-", ".part", getCacheDir());
                String id = String.valueOf(nextPart++);
                parts.put(id, tmp);
                meta.put(id, new String[]{safeName(fileName),
                        mime == null || mime.isEmpty() ? "application/octet-stream" : mime});
                return id;
            } catch (IOException e) {
                return "";
            }
        }

        @JavascriptInterface
        public synchronized boolean appendFile(String id, String base64) {
            File tmp = parts.get(id);
            if (tmp == null) return false;
            try (FileOutputStream out = new FileOutputStream(tmp, true)) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException | IllegalArgumentException e) {
                parts.remove(id);
                meta.remove(id);
                tmp.delete();
                return false;
            }
        }

        @JavascriptInterface
        public synchronized void finishFile(String id) {
            final File tmp = parts.remove(id);
            final String[] m = meta.remove(id);
            if (tmp == null || m == null) {
                toastOnUi("Couldn't save the file");
                return;
            }
            runOnUiThread(() -> save(tmp, m[0], m[1]));
        }

        /** The web app tells us its theme colour so the bars match (dark / light mode). */
        @JavascriptInterface
        public void setSystemBars(String hexColor, boolean lightBackground) {
            final int c;
            try {
                c = Color.parseColor(hexColor);
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(() -> {
                web.setBackgroundColor(c);
                applySystemBars(c, lightBackground);
            });
        }

        @JavascriptInterface
        public void copyText(String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("Akshara", text));
                }
            });
        }
    }

    private static String safeName(String n) {
        if (n == null || n.trim().isEmpty()) return "akshara-file";
        return n.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    /** Copy a finished temp file to Downloads/Akshara, then delete the temp file. */
    private void save(File tmp, String name, String mime) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            saveWithMediaStore(tmp, name, mime);
            return;
        }
        if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            if (pendingFile != null) pendingFile.delete();
            pendingFile = tmp;
            pendingName = name;
            requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 7);
            return;
        }
        saveLegacy(tmp, name);
    }

    private static void copy(File from, OutputStream out) throws IOException {
        try (InputStream in = new FileInputStream(from)) {
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_PICK) {
            if (pickCallback != null) {
                Uri[] result = null;
                if (resultCode == Activity.RESULT_OK && data != null) {
                    if (data.getData() != null) {
                        result = new Uri[]{data.getData()};
                    } else if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                        result = new Uri[]{data.getClipData().getItemAt(0).getUri()};
                    }
                }
                pickCallback.onReceiveValue(result);
                pickCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != 7 || pendingFile == null) return;
        File f = pendingFile;
        String n = pendingName;
        pendingFile = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            saveLegacy(f, n);
        } else {
            f.delete();
            toast("Storage permission is needed to save to Downloads");
        }
    }

    private void saveWithMediaStore(File tmp, String name, String mime) {
        ContentResolver cr = getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Akshara");
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) {
            tmp.delete();
            toast("Couldn't save the file");
            return;
        }
        try (OutputStream out = cr.openOutputStream(uri)) {
            if (out == null) throw new IOException("no stream");
            copy(tmp, out);
            toast("Saved to Downloads/Akshara: " + name);
        } catch (IOException e) {
            cr.delete(uri, null, null);
            toast("Couldn't save the file");
        } finally {
            tmp.delete();
        }
    }

    private void saveLegacy(File tmp, String name) {
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Akshara");
        if (!dir.exists() && !dir.mkdirs()) {
            tmp.delete();
            toast("Couldn't create Downloads/Akshara");
            return;
        }
        File f = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(f)) {
            copy(tmp, out);
            toast("Saved to Downloads/Akshara: " + name);
        } catch (IOException e) {
            toast("Couldn't save the file");
        } finally {
            tmp.delete();
        }
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
    }

    private void toastOnUi(String msg) {
        runOnUiThread(() -> toast(msg));
    }
}
