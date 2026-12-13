package com.mathstudy.dongting.preview;

import android.app.Activity;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String START_URL = "https://appassets.androidplatform.net/assets/index.html";
    private WebView game;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean resumed, pageReady;
    private Boolean musicWanted;
    private int audioSession;
    private final Runnable checkMusic = this::checkMusicPreference;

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
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    String reason = message.message();
                    android.util.Log.e("DongtingGame", "Line " + message.lineNumber() + " "
                            + reason.substring(0, Math.min(180, reason.length())));
                }
                return true;
            }
        });
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Stream the packaged HTML. The WebView never receives a giant data URL.
                if (request.isForMainFrame() && START_URL.equals(request.getUrl().toString())) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                    } catch (IOException error) {
                        android.util.Log.e("DongtingGame", "Missing bundled game", error);
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (isDestroyed()) return;
                pageReady = true;
                setActivityActive(resumed);
                if (resumed) checkMusicPreference();
                else setAudioActive(false);
            }
        });
        setContentView(game);
        hideBars();

        // A stable origin keeps localStorage across launches. No URL is fetched.
        game.loadUrl(START_URL);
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
        if (focused) hideBars();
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
    // No permanent polling or JavaScript-to-native bridge is needed.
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
    }

    @Override protected void onDestroy() {
        setContentView(new View(this));
        game.destroy();
        super.onDestroy();
    }
}
