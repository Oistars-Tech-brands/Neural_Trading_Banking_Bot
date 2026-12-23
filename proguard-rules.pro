# ProGuard / R8 rules
#
# This project is currently a Vite/React web application, so these rules are
# not consumed by npm run build. Keep this file only if the app is wrapped in
# Android WebView or bundled alongside Android/Kotlin/Java dependencies.

-dontwarn kotlin.**
-dontwarn kotlinx.**

# Preserve classes used through reflection or serialization. Adjust these
# package names to match the real Android wrapper modules before use.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Supabase/PostgreSQL wrapper code must not be shrinked from an Android bridge
# unless reflection-free, type-safe implementations replace it.
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# Keep app entry points that Android or a WebView bridge invokes by name.
-keep public class * extends android.app.Activity
-keep public class * extends android.webkit.WebView
-keep public class * extends android.webkit.WebViewClient
-keep public class * extends android.webkit.WebChromeClient
