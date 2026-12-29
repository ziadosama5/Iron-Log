package app.ironlog;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

/**
 * Draws the page over the whole screen: behind the clock, the notch and the gesture line.
 * The page learns how much room they take through window.IronBars.insets() (read before the first paint) and through
 * the CSS variables --sat --sar --sab --sal (sent again whenever they change). env(safe-area-inset-*) is not reliable
 * in every Android WebView, so it is not used here.
 */
public class MainActivity extends BridgeActivity {

    private volatile String insets = "0,0,0,0";

    /** The two calls the page can make. No data goes in or out except these numbers and one yes/no. */
    private class Bars {

        @JavascriptInterface
        public String insets() {
            return insets;
        }

        @JavascriptInterface
        public void setDark(boolean dark) {
            runOnUiThread(() -> lightBars(!dark));
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        bridgeBuilder.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    tellPage();
                }
            }
        );
        super.onCreate(savedInstanceState);
        if (bridge == null) return; // no usable WebView on this phone: Capacitor shows its own message
        fullScreen();
        WebView web = bridge.getWebView();
        web.addJavascriptInterface(new Bars(), "IronBars");
        View holder = (View) web.getParent();
        ViewCompat.setOnApplyWindowInsetsListener(
            holder,
            (view, all) -> {
                Insets bars = all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                int keyboard = all.isVisible(WindowInsetsCompat.Type.ime()) ? all.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0;
                view.setPadding(0, 0, 0, keyboard); // the page ends above the keyboard, as before
                float d = getResources().getDisplayMetrics().density;
                insets = String.format(Locale.US, "%.2f,%.2f,%.2f,%.2f", bars.top / d, bars.right / d, keyboard > 0 ? 0f : bars.bottom / d, bars.left / d);
                tellPage();
                return WindowInsetsCompat.CONSUMED;
            }
        );
        ViewCompat.requestApplyInsets(holder);
    }

    private void fullScreen() {
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        // Before Android 8 the three buttons are always white, so they keep a dark strip there.
        window.setNavigationBarColor(Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? Color.TRANSPARENT : 0x99000000);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams p = window.getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        lightBars(true); // the launch screen is yellow: dark clock and battery
    }

    private void lightBars(boolean light) {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setAppearanceLightStatusBars(light);
        c.setAppearanceLightNavigationBars(light);
    }

    private void tellPage() {
        if (bridge == null) return;
        String js =
            "'" + insets + "'.split(',').forEach(function(v,i){document.documentElement.style.setProperty('--sa'+'trbl'[i],v+'px')})";
        bridge.getWebView().post(() -> bridge.getWebView().evaluateJavascript(js, null));
    }
}
