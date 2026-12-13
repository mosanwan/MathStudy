package com.mathstudy.dongting.preview;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.util.JsonReader;
import android.util.JsonToken;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.StringReader;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String START_URL = "https://appassets.androidplatform.net/assets/index.html";
    private static final int EXPORT_SAVE = 301, IMPORT_SAVE = 302;
    private static final int MAX_SAVE_BYTES = 512 * 1024;
    // JavascriptInterface is exposed to every frame. Only the bundled main document
    // may run scripts, and it cannot create a child browsing context.
    private static final String POLICY = "frame-src 'none'; object-src 'none'; "
            + "base-uri 'none'; form-action 'none'; script-src 'unsafe-inline'";
    private WebView game;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean resumed, pageReady;
    private Boolean musicWanted;
    private int audioSession;
    private final Runnable checkMusic = this::checkMusicPreference;
    private final ExecutorService fileWorker = Executors.newSingleThreadExecutor();
    private final Runnable deliverFile = this::deliverFileResult;
    private boolean fileBusy, delivering;
    private int picker;
    private byte[] exportBytes;
    private String pendingResult;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        audio = getSystemService(AudioManager.class);
        game = new WebView(this);
        game.setBackgroundColor(0xff087f79);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);

        WebSettings settings = game.getSettings();
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        game.addJavascriptInterface(new CatFiles(), "CatFiles");
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    android.util.Log.e("DongtingGame", "Script error on line " + message.lineNumber());
                }
                return true;
            }
        });
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Stream the packaged HTML. The WebView never receives a giant data URL.
                if (bundledPage(request)) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                                Collections.singletonMap("Content-Security-Policy", POLICY),
                                getAssets().open("index.html"));
                    } catch (IOException error) {
                        android.util.Log.e("DongtingGame", "Missing bundled game", error);
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !bundledPage(request);
            }

            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                pageReady = false;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (isDestroyed() || !START_URL.equals(url) || !START_URL.equals(view.getUrl())) return;
                pageReady = true;
                setActivityActive(resumed);
                if (resumed) checkMusicPreference();
                else setAudioActive(false);
                deliverFileResult();
            }
        });
        setContentView(game);
        hideBars();

        // A stable origin keeps localStorage across launches. No URL is fetched.
        game.loadUrl(START_URL);
    }

    private static boolean bundledPage(WebResourceRequest request) {
        return request.isForMainFrame() && "GET".equals(request.getMethod())
                && START_URL.equals(request.getUrl().toString());
    }

    private boolean gameAvailable() {
        return resumed && pageReady && !isFinishing() && !isDestroyed()
                && START_URL.equals(game.getUrl());
    }

    // No filename, URI or path comes from JavaScript. A document must be picked
    // afresh for each operation. All transaction state lives on the UI thread.
    private final class CatFiles {
        @JavascriptInterface public void exportSave(String json) {
            runOnUiThread(() -> beginFile(EXPORT_SAVE, json));
        }

        @JavascriptInterface public void importSave() {
            runOnUiThread(() -> beginFile(IMPORT_SAVE, null));
        }
    }

    private static void checkJson(String json) throws IOException {
        try (JsonReader reader = new JsonReader(new StringReader(json))) {
            reader.setLenient(false);
            if (reader.peek() != JsonToken.BEGIN_OBJECT) throw new IOException();
            reader.skipValue();
            if (reader.peek() != JsonToken.END_DOCUMENT) throw new IOException();
        }
    }

    private void beginFile(int action, String json) {
        if (!gameAvailable() || fileBusy) return;
        fileBusy = true;
        if (action == IMPORT_SAVE) {
            chooseDocument(action, null);
            return;
        }
        if (json == null || json.length() > MAX_SAVE_BYTES) {
            fileResult("error", "");
            return;
        }
        fileWorker.execute(() -> {
            try {
                ByteBuffer encoded = StandardCharsets.UTF_8.newEncoder().encode(CharBuffer.wrap(json));
                if (encoded.remaining() > MAX_SAVE_BYTES) throw new IOException();
                checkJson(json);
                byte[] bytes = new byte[encoded.remaining()];
                encoded.get(bytes);
                runOnUiThread(() -> chooseDocument(action, bytes));
            } catch (IOException | RuntimeException error) {
                runOnUiThread(() -> fileResult("error", ""));
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void chooseDocument(int action, byte[] bytes) {
        if (!gameAvailable()) {
            fileResult("cancel", "");
            return;
        }
        boolean create = action == EXPORT_SAVE;
        Intent intent = new Intent(create ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json")
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        if (create) {
            String stamp = new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.ROOT).format(new Date());
            intent.putExtra(Intent.EXTRA_TITLE, "MathStudy-" + stamp + ".json");
        }
        picker = action;
        exportBytes = bytes;
        try {
            startActivityForResult(intent, action);
        } catch (RuntimeException unavailable) {
            picker = 0;
            exportBytes = null;
            fileResult("error", "");
        }
    }

    @SuppressWarnings("deprecation")
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (picker == 0 || request != picker) return;
        picker = 0;
        final byte[] bytes = exportBytes;
        exportBytes = null;
        if (result == RESULT_CANCELED) {
            fileResult("cancel", "");
            return;
        }
        try {
            Uri uri = data == null ? null : data.getData();
            if (result != RESULT_OK || uri == null || uri.getAuthority() == null
                    || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())
                    || DocumentsContract.isTreeUri(uri)) {
                fileResult("error", "");
                return;
            }
            fileWorker.execute(() -> {
                try {
                    if (request == EXPORT_SAVE) {
                        // Write only. Never enumerate the destination or read the exported document.
                        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                            if (out == null) throw new IOException();
                            out.write(bytes);
                        }
                        runOnUiThread(() -> fileResult("exported", ""));
                    } else {
                        String payload = readDocument(uri);
                        runOnUiThread(() -> fileResult("imported", payload));
                    }
                } catch (IOException | RuntimeException error) {
                    runOnUiThread(() -> fileResult("error", ""));
                }
            });
        } catch (RuntimeException error) {
            fileResult("error", "");
        }
    }

    private String readDocument(Uri uri) throws IOException {
        ContentResolver resolver = getContentResolver();
        if (DocumentsContract.Document.MIME_TYPE_DIR.equals(resolver.getType(uri))) throw new IOException();
        // Providers may report no size, or the wrong size. Read at most one byte over the limit.
        byte[] bytes = new byte[MAX_SAVE_BYTES + 1];
        int n = 0;
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) throw new IOException();
            while (n < bytes.length) {
                int count = in.read(bytes, n, bytes.length - n);
                if (count < 0) break;
                if (count == 0) throw new IOException();
                n += count;
            }
        }
        if (n == 0 || n > MAX_SAVE_BYTES) throw new IOException();
        checkJson(StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes, 0, n)).toString());
        return Base64.encodeToString(bytes, 0, n, Base64.NO_WRAP);
    }

    // onActivityResult may precede onResume. Deliver only after the game's own
    // lifecycle callback has run. The bridge never reopens the parent session.
    private void fileResult(String status, String base64) {
        if (isFinishing() || isDestroyed()) return;
        pendingResult = "(function(){if(document.hidden||typeof window.onCatFile!=='function')return false;"
                + "var text='';"
                + (base64.isEmpty() ? "" :
                    "try{var b=atob('" + base64 + "');"
                    + "var u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);"
                    + "text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(u);"
                    + "}catch(e){window.onCatFile('error','');return true;}")
                + "window.onCatFile('" + status + "',text);return true;})()";
        deliverFileResult();
    }

    private void deliverFileResult() {
        if (pendingResult == null || delivering || !gameAvailable() || !hasWindowFocus()) return;
        delivering = true;
        game.evaluateJavascript(pendingResult, sent -> {
            delivering = false;
            if (isDestroyed() || isFinishing()) return;
            if ("false".equals(sent)) {
                if (gameAvailable()) game.postDelayed(deliverFile, 150);
                return;
            }
            pendingResult = null;
            fileBusy = false;
        });
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            hideBars();
            deliverFileResult();
        }
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        game.evaluateJavascript("typeof window.gameBack === 'function' && window.gameBack() === true",
                handled -> { if (!"true".equals(handled) && !isDestroyed()) finish(); });
    }

    private void setActivityActive(boolean active) {
        game.evaluateJavascript("typeof window.setGameActivityActive === 'function' && "
                + "window.setGameActivityActive(" + active + ")", null);
    }

    private void setAudioActive(boolean active) {
        game.evaluateJavascript("typeof window.setGameAudioActive === 'function' && "
                + "window.setGameAudioActive(" + active + ")", null);
    }

    private void releaseFocus() {
        if (focus == null) return;
        audio.abandonAudioFocusRequest(focus);
        focus = null;
    }

    private void onFocusChanged(int change) {
        if (!resumed || focus == null) return;
        setAudioActive(change == AudioManager.AUDIOFOCUS_GAIN);
        if (change == AudioManager.AUDIOFOCUS_LOSS) releaseFocus();
    }

    private void checkMusicPreference() {
        if (!resumed || !pageReady) return;
        final int session = audioSession;
        game.evaluateJavascript("typeof window.gameMusicWanted === 'function' && "
                + "window.gameMusicWanted() === true", result -> {
            if (!resumed || session != audioSession) return;
            boolean wanted = "true".equals(result);
            // Do not steal focus back on the next tap after a permanent loss.
            if (musicWanted != null && wanted == musicWanted) return;
            musicWanted = wanted;
            if (!wanted) {
                releaseFocus();
                setAudioActive(true); // The game can still play short effects if enabled.
                return;
            }
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                    .setOnAudioFocusChangeListener(change -> { if (session == audioSession) onFocusChanged(change); })
                    .setAcceptsDelayedFocusGain(true)
                    .setWillPauseWhenDucked(true)
                    .build();
            int status = audio.requestAudioFocus(focus);
            if (status == AudioManager.AUDIOFOCUS_REQUEST_FAILED) focus = null;
            setAudioActive(status == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        });
    }

    // Let WebView finish applying touch and keyboard settings before reading them.
    // Music preferences are independent of the document picker.
    private void afterInput() {
        game.removeCallbacks(checkMusic);
        game.postDelayed(checkMusic, 100);
    }

    @Override public boolean dispatchTouchEvent(MotionEvent event) {
        boolean handled = super.dispatchTouchEvent(event);
        if (event.getActionMasked() == MotionEvent.ACTION_UP) afterInput();
        return handled;
    }

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        boolean handled = super.dispatchKeyEvent(event);
        if (event.getAction() == KeyEvent.ACTION_UP) afterInput();
        return handled;
    }

    @Override protected void onPause() {
        resumed = false;
        audioSession++;
        game.removeCallbacks(checkMusic);
        game.removeCallbacks(deliverFile);
        if (pageReady) {
            setActivityActive(false);
            setAudioActive(false);
        }
        releaseFocus();
        musicWanted = null;
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        resumed = true;
        if (pageReady) setActivityActive(true);
        checkMusicPreference();
        deliverFileResult();
    }

    @Override protected void onDestroy() {
        fileWorker.shutdownNow();
        pendingResult = null;
        exportBytes = null;
        game.removeCallbacks(deliverFile);
        game.removeJavascriptInterface("CatFiles");
        setContentView(new View(this));
        game.destroy();
        super.onDestroy();
    }
}
