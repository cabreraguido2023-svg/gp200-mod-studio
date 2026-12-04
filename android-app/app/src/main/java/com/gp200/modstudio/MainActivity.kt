package com.gp200.modstudio

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import java.util.UUID
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.sqrt

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var rootContainer: FrameLayout
    private var browserPanel: LinearLayout? = null
    private var browserWebView: WebView? = null
    private var browserTitleView: TextView? = null
    private var browserSubView: TextView? = null
    private var browserProgress: ProgressBar? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var lastAutoImportedUrl: String = ""
    private var autoImportEnabled: Boolean = true
    private var pendingExtractRunnable: Runnable? = null
    private lateinit var usbMidi: Gp200UsbMidi
    private val ioPool = Executors.newCachedThreadPool()
    private val sppUuid: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

    @Volatile private var btSocket: BluetoothSocket? = null
    @Volatile private var btOut: OutputStream? = null
    private val btWriteLock = Any()
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private val FILE_CHOOSER_REQ = 202
    private val MIC_PERM_REQ = 203
    @Volatile private var tunerRunning: Boolean = false
    @Volatile private var tunerRecord: AudioRecord? = null
    private val tunerSessionId = java.util.concurrent.atomic.AtomicLong(0L)

    private fun openExternalBrowser(urlStr: String) {
        try {
            val uri = Uri.parse(urlStr)
            val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        } catch (_: Exception) {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Keep screen awake on stage
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        usbMidi = Gp200UsbMidi(this)

        requestBtPermissionsIfNeeded()

        webView = WebView(this)
        webView.setBackgroundColor(0xFF000000.toInt())
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                // Never let external websites (CifraClub, Ultimate Guitar, TONE3000) hijack our app WebView!
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    openExternalBrowser(url)
                    return true
                }
                return false
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                    openExternalBrowser(url)
                    return true
                }
                return false
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                return try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    @Suppress("DEPRECATION")
                    startActivityForResult(Intent.createChooser(intent, "Elegir archivo"), FILE_CHOOSER_REQ)
                    true
                } catch (_: Exception) {
                    fileChooserCallback = null
                    false
                }
            }
        }

        val ws: WebSettings = webView.settings
        ws.javaScriptEnabled = true
        ws.domStorageEnabled = true
        ws.allowFileAccess = true
        @Suppress("DEPRECATION")
        ws.allowUniversalAccessFromFileURLs = true
        @Suppress("DEPRECATION")
        ws.allowFileAccessFromFileURLs = true
        ws.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        ws.cacheMode = WebSettings.LOAD_DEFAULT

        webView.addJavascriptInterface(GP200Bridge(), "GP200Android")
        rootContainer = FrameLayout(this)
        rootContainer.setBackgroundColor(0xFF000000.toInt())
        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        setContentView(rootContainer)
        loadAppEntry()
    }

    private fun dp(v: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics
    ).toInt()

    private fun isSearchResultsUrl(url: String): Boolean {
        val u = url.lowercase()
        if (u.isBlank() || u == "about:blank") return true
        if (u.contains("google.") && (u.contains("/search") || u.contains("/sorry") || u.endsWith("google.com/") || u.endsWith("google.com.ar/"))) return true
        if (u.contains("duckduckgo.com/") || u.contains("bing.com/search")) return true
        if (u.contains("cifraclub.com/?q=") || u.contains("cifraclub.com.br/?q=") || u.contains("ultimate-guitar.com/search")) return true
        return false
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun ensureSongBrowserPanel() {
        if (browserPanel != null) return

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B0D12"))
            visibility = View.GONE
            isClickable = true
            isFocusable = true
        }

        // Top native bar (respects Android status bar / cutout insets)
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#131722"))
            setPadding(dp(8), dp(8), dp(8), dp(8))
        }
        topBar.setOnApplyWindowInsetsListener { v, insets ->
            val topInset = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                insets.getInsets(android.view.WindowInsets.Type.statusBars()).top
            } else {
                @Suppress("DEPRECATION") insets.systemWindowInsetTop
            }
            v.setPadding(dp(8), topInset + dp(8), dp(8), dp(8))
            insets
        }

        fun makeTopBtn(label: String, bgHex: String, fgHex: String): Button {
            return Button(this).apply {
                text = label
                isAllCaps = false
                setTextColor(Color.parseColor(fgHex))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
                setPadding(dp(11), dp(4), dp(11), dp(4))
                minWidth = dp(38)
                minimumWidth = dp(38)
                minHeight = dp(36)
                minimumHeight = dp(36)
                background = GradientDrawable().apply {
                    setColor(Color.parseColor(bgHex))
                    cornerRadius = dp(18).toFloat()
                }
            }
        }

        val closeBtn = makeTopBtn("✕", "#1E2433", "#F3F4F6").apply {
            setOnClickListener { closeSongWebBrowser() }
        }
        val backBtn = makeTopBtn("◀", "#1E2433", "#F3F4F6").apply {
            setOnClickListener {
                val bv = browserWebView
                if (bv != null && bv.canGoBack()) bv.goBack()
                else closeSongWebBrowser()
            }
        }

        val titleCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(8), 0, dp(8), 0)
        }
        val titleTv = TextView(this).apply {
            text = "Buscador de canciones"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }
        val subTv = TextView(this).apply {
            text = "Entrá a una página con acordes para importarlos"
            setTextColor(Color.parseColor("#9CA3AF"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }
        titleCol.addView(titleTv)
        titleCol.addView(subTv)

        val importBtn = makeTopBtn("⬇ Importar", "#16A34A", "#FFFFFF").apply {
            setOnClickListener { extractChordsFromBrowser(manual = true) }
        }

        topBar.addView(closeBtn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            rightMargin = dp(5)
        })
        topBar.addView(backBtn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        topBar.addView(titleCol, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        topBar.addView(importBtn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        val prog = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            visibility = View.GONE
        }

        val bv = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0B0D12"))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.setSupportZoom(true)
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    prog.progress = newProgress
                    prog.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
                }
                override fun onReceivedTitle(view: WebView?, title: String?) {
                    if (!title.isNullOrBlank()) titleTv.text = title
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val u = request?.url?.toString() ?: return false
                    if (u.startsWith("http://") || u.startsWith("https://")) return false
                    return true
                }
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    val curUrl = url ?: return
                    if (isSearchResultsUrl(curUrl)) {
                        subTv.text = "Elegí una página de acordes (CifraClub, LaCuerda, UG...)"
                        return
                    }
                    subTv.text = "Buscando acordes en esta página..."
                    if (autoImportEnabled && curUrl != lastAutoImportedUrl) {
                        scheduleAutoExtract(curUrl, 950L, allowRetry = true)
                    }
                }
            }
        }

        panel.addView(topBar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        panel.addView(prog, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3)))
        panel.addView(bv, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))

        rootContainer.addView(
            panel,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        browserPanel = panel
        browserWebView = bv
        browserTitleView = titleTv
        browserSubView = subTv
        browserProgress = prog
    }

    private fun scheduleAutoExtract(expectedUrl: String, delayMs: Long, allowRetry: Boolean) {
        pendingExtractRunnable?.let { mainHandler.removeCallbacks(it) }
        val r = Runnable {
            val panel = browserPanel
            val bv = browserWebView
            if (panel == null || bv == null || panel.visibility != View.VISIBLE) return@Runnable
            if (bv.url != expectedUrl || expectedUrl == lastAutoImportedUrl) return@Runnable
            extractChordsFromBrowser(manual = false) { found ->
                if (!found && allowRetry && browserPanel?.visibility == View.VISIBLE && browserWebView?.url == expectedUrl) {
                    scheduleAutoExtract(expectedUrl, 1600L, allowRetry = false)
                }
            }
        }
        pendingExtractRunnable = r
        mainHandler.postDelayed(r, delayMs)
    }

    private fun openSongWebBrowser(query: String, autoImport: Boolean) {
        runOnUiThread {
            ensureSongBrowserPanel()
            autoImportEnabled = autoImport
            lastAutoImportedUrl = ""
            pendingExtractRunnable?.let { mainHandler.removeCallbacks(it) }
            val trimmed = query.trim()
            val url = if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                trimmed
            } else {
                val q = if (trimmed.isNotEmpty()) "$trimmed acordes letra" else "acordes guitarra cifraclub"
                "https://www.google.com/search?q=${URLEncoder.encode(q, "UTF-8")}"
            }
            browserTitleView?.text = if (trimmed.isNotEmpty()) "Buscar: $trimmed" else "Buscar canciones"
            browserSubView?.text = "Cargando resultados de Google..."
            browserPanel?.visibility = View.VISIBLE
            browserWebView?.onResume()
            browserWebView?.clearHistory()
            browserWebView?.loadUrl(url)
        }
    }

    private fun closeSongWebBrowser() {
        runOnUiThread {
            pendingExtractRunnable?.let { mainHandler.removeCallbacks(it) }
            browserPanel?.visibility = View.GONE
            browserWebView?.let { bv ->
                bv.stopLoading()
                bv.loadUrl("about:blank")
                bv.onPause()
            }
        }
    }

    private fun extractChordsFromBrowser(manual: Boolean, onDone: ((Boolean) -> Unit)? = null) {
        val bv = browserWebView ?: run { onDone?.invoke(false); return }
        val curUrl = bv.url ?: ""
        val js = """
            (() => {
              try {
                const chordTok = /^[A-G][#b]?(?:maj|min|m|M|dim|aug|sus|add|º|ø|\+|-)?[0-9]{0,2}(?:(?:sus|add|maj|min|dim|aug|no|b|#)[0-9]{0,2})*(?:\/[A-G][#b]?)?$/;
                const latinTok = /^(?:Do|Re|Mi|Fa|Sol|La|Si)[#b]?(?:m|maj|min|dim|aug|sus|add)?[0-9]{0,2}$/i;
                const scoreText = (txt) => {
                  const lines = String(txt || '').split(/\r?\n/);
                  let chordLines = 0, lyricLines = 0;
                  for (const ln of lines) {
                    const t = ln.trim();
                    if (!t) continue;
                    const toks = t.split(/[\s|()\[\]]+/).filter(Boolean);
                    if (!toks.length) continue;
                    let ch = 0, nn = 0;
                    for (const tk of toks) {
                      if (/^([xX][0-9]+|[0-9]+[xX]|[-–—\/\\.,:;*•·]+)$/.test(tk)) continue;
                      nn++;
                      if (chordTok.test(tk) || latinTok.test(tk)) ch++;
                    }
                    if (nn > 0 && ch / nn >= 0.65 && !(nn === 1 && (toks[0] === 'A' || toks[0] === 'E'))) chordLines++;
                    else if (t.length > 6) lyricLines++;
                  }
                  return { chordLines, lyricLines, len: txt.length };
                };

                const cands = [];
                const pushEl = (el, bonus) => {
                  if (!el) return;
                  const txt = (el.innerText || el.textContent || '').replace(/\u00a0/g, ' ').trim();
                  if (txt.length < 40 || txt.length > 45000) return;
                  const sc = scoreText(txt);
                  cands.push({ txt, chordLines: sc.chordLines, lyricLines: sc.lyricLines, score: sc.chordLines * 14 + Math.min(sc.lyricLines, 60) * 2 + bonus });
                };

                // Priority selectors: CifraClub, Ultimate Guitar, LaCuerda, AcordesWeb, E-Chords, generic <pre>
                document.querySelectorAll('.cifra_cnt pre, #t_body pre, [data-name="tab"] pre, code pre, .js-tab-content pre, pre').forEach(el => pushEl(el, 35));
                document.querySelectorAll('.cifra_cnt, #t_body, .js-tab-content, [class*="chord"], [class*="cifra"], article').forEach(el => pushEl(el, 0));

                cands.sort((a, b) => b.score - a.score);
                const best = cands[0];
                if (!best) return JSON.stringify({ ok: false });

                const getText = (sel) => {
                  const el = document.querySelector(sel);
                  return el ? (el.innerText || el.textContent || '').trim() : '';
                };

                let title = getText('h1.t1') || getText('#t_H1') || getText('h1') || document.title || '';
                let artist = getText('h2.t3 a') || getText('h2.t3') || getText('.t3 a') || getText('header a[href*="/artist/"]') || getText('h2 a') || '';
                let key = getText('#cifra_tom a') || getText('.cifra_tom a') || '';

                // Clean common site suffixes from title
                title = title
                  .replace(/\s*[-|–]\s*(Cifra\s*Club|Ultimate\s*Guitar|LaCuerda(\.net)?|AcordesWeb|E-Chords|Cifras\.com\.br).*$/i, '')
                  .replace(/\s*(Chords|Acordes|Cifra|Tab)\s*(by\s+.*)?$/i, '')
                  .trim();
                if (!artist && title.includes(' - ')) {
                  const parts = title.split(' - ');
                  if (parts.length >= 2) { artist = parts[0].trim(); title = parts.slice(1).join(' - ').trim(); }
                }

                // Clean stray UI lines inside extracted block
                const body = best.txt
                  .split(/\r?\n/)
                  .filter(l => !/^(imprimir|auto-?scroll|cifra club|ver acordes|afinaci[oó]n|transponer|tom:|capotraste)/i.test(l.trim()))
                  .join('\n')
                  .replace(/\n{4,}/g, '\n\n')
                  .trim();

                return JSON.stringify({
                  ok: true,
                  title: title || 'Canción importada',
                  artist,
                  key: key.replace(/^tom:\s*/i, '').trim(),
                  body,
                  chordLines: best.chordLines,
                  url: location.href
                });
              } catch (err) {
                return JSON.stringify({ ok: false, error: String(err) });
              }
            })()
        """.trimIndent()

        bv.evaluateJavascript(js) { raw ->
            try {
                // evaluateJavascript returns a JSON-encoded string literal
                val unwrapped = JSONObject("{\"v\":$raw}").optString("v", "")
                if (unwrapped.isBlank()) {
                    onDone?.invoke(false)
                    return@evaluateJavascript
                }
                val obj = JSONObject(unwrapped)
                val ok = obj.optBoolean("ok", false)
                val chordLines = obj.optInt("chordLines", 0)
                val body = obj.optString("body", "")
                val validAuto = ok && chordLines >= 3 && body.length >= 80
                val validManual = ok && body.length >= 30

                if ((!manual && validAuto) || (manual && validManual)) {
                    lastAutoImportedUrl = curUrl
                    browserSubView?.text = "✓ Acordes importados: ${obj.optString("title")}"
                    val payload = JSONObject.quote(obj.toString())
                    evalJs("window.__onWebSongImported && window.__onWebSongImported(JSON.parse($payload));")
                    closeSongWebBrowser()
                    onDone?.invoke(true)
                } else {
                    if (manual) {
                        browserSubView?.text = "No se encontraron acordes acá. Entrá a la página de la canción."
                    } else {
                        browserSubView?.text = "Navegá hasta los acordes o tocá ⬇ Importar"
                    }
                    onDone?.invoke(false)
                }
            } catch (_: Exception) {
                onDone?.invoke(false)
            }
        }
    }

    private fun currentVersionCode(): Long {
        return try {
            val pi = packageManager.getPackageInfo(packageName, 0)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
        } catch (_: Exception) { 1L }
    }

    private fun currentVersionName(): String {
        return try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: "1.1.0"
        } catch (_: Exception) { "1.1.0" }
    }

    private fun loadAppEntry() {
        val prefs = getSharedPreferences("gp200_ota", Context.MODE_PRIVATE)
        val vc = currentVersionCode()
        val otaForVc = prefs.getLong("ota_for_vc", -1L)
        val otaHtml = File(filesDir, "www/mobile.html")
        // Use OTA UI only if it was downloaded for the currently installed APK version
        if (otaHtml.exists() && otaForVc == vc) {
            webView.loadUrl("file://${otaHtml.absolutePath}")
        } else {
            webView.loadUrl("file:///android_asset/www/mobile.html")
        }
    }

    private fun requestBtPermissionsIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(
                    arrayOf(Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN),
                    101
                )
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == FILE_CHOOSER_REQ) {
            val cb = fileChooserCallback
            fileChooserCallback = null
            if (cb != null) {
                val res = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
                cb.onReceiveValue(res)
            }
            return
        }
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val panel = browserPanel
        val bv = browserWebView
        if (panel != null && panel.visibility == View.VISIBLE) {
            if (bv != null && bv.canGoBack()) {
                bv.goBack()
            } else {
                closeSongWebBrowser()
            }
            return
        }
        webView.evaluateJavascript("window.__onAndroidBack ? window.__onAndroidBack() : false") { res ->
            if (res != "true") {
                runOnUiThread {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        @Suppress("DEPRECATION")
                        super.onBackPressed()
                    }
                }
            }
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        if (requestCode == MIC_PERM_REQ) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startNativeTunerInternal()
            } else {
                evalJs("window.__onNativeTunerStatus && window.__onNativeTunerStatus('error', 'Permiso de micrófono denegado');")
            }
            return
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    }

    override fun onResume() {
        super.onResume()
        evalJs("window.__onAppResume && window.__onAppResume();")
    }

    override fun onPause() {
        val wasRunning = tunerRunning
        stopNativeTunerInternal()
        if (wasRunning) {
            evalJs("window.__onNativeTunerStatus && window.__onNativeTunerStatus('paused', '');")
        }
        super.onPause()
    }

    override fun onDestroy() {
        stopNativeTunerInternal()
        closeBluetooth()
        usbMidi.disconnect()
        ioPool.shutdownNow()
        super.onDestroy()
    }

    private fun stopNativeTunerInternal() {
        tunerSessionId.incrementAndGet()
        tunerRunning = false
        val rec = tunerRecord
        tunerRecord = null
        if (rec != null) {
            try { rec.stop() } catch (_: Exception) {}
            try { rec.release() } catch (_: Exception) {}
        }
    }

    @SuppressLint("MissingPermission")
    private fun startNativeTunerInternal() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            runOnUiThread {
                requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), MIC_PERM_REQ)
            }
            return
        }
        stopNativeTunerInternal()
        val sid = tunerSessionId.incrementAndGet()
        tunerRunning = true

        ioPool.execute {
            val sr = 44100
            val winSize = 4096
            val hopSize = 1024
            val minBuf = AudioRecord.getMinBufferSize(sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
            val bufBytes = maxOf(minBuf * 2, winSize * 2)

            // Prefer UNPROCESSED raw mic (no Android voice high-pass filter cutting low E2 / Drop D!)
            val sources = intArrayOf(
                MediaRecorder.AudioSource.UNPROCESSED,
                MediaRecorder.AudioSource.VOICE_RECOGNITION,
                MediaRecorder.AudioSource.MIC
            )
            var rec: AudioRecord? = null
            for (src in sources) {
                try {
                    val cand = AudioRecord(src, sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bufBytes)
                    if (cand.state == AudioRecord.STATE_INITIALIZED) {
                        rec = cand
                        break
                    } else {
                        cand.release()
                    }
                } catch (_: Exception) {}
            }
            if (rec == null || tunerSessionId.get() != sid) {
                if (rec != null) try { rec.release() } catch (_: Exception) {}
                if (tunerSessionId.get() == sid) {
                    tunerRunning = false
                    evalJs("window.__onNativeTunerStatus && window.__onNativeTunerStatus('error', 'No se pudo iniciar el micrófono');")
                }
                return@execute
            }

            tunerRecord = rec
            try {
                rec.startRecording()
                evalJs("window.__onNativeTunerStatus && window.__onNativeTunerStatus('started', '');")

                val ring = FloatArray(winSize)
                val centered = FloatArray(winSize)
                val pcm = ShortArray(hopSize)
                val half = winSize / 2
                val minTau = 24   // ~1837 Hz (Violin, Mandolin, Charango, Walaycho)
                val maxTau = 1660 // ~26.5 Hz (5/6-string Bass B0 & Drop A!)
                val diff = FloatArray(maxTau + 2)
                val cmndf = FloatArray(maxTau + 2)
                var filled = 0
                var silentHops = 0

                while (tunerRunning && tunerSessionId.get() == sid) {
                    val read = rec.read(pcm, 0, hopSize)
                    if (read <= 0) continue

                    // Shift ring buffer and append normalized PCM samples
                    System.arraycopy(ring, read, ring, 0, winSize - read)
                    for (i in 0 until read) {
                        ring[winSize - read + i] = pcm[i] / 32768f
                    }
                    if (filled < winSize) {
                        filled += read
                        if (filled < winSize) continue
                    }
                    var mean = 0f
                    for (i in 0 until winSize) mean += ring[i]
                    mean /= winSize

                    var energy = 0.0
                    for (i in 0 until winSize) {
                        val v = ring[i] - mean
                        centered[i] = v
                        energy += (v * v).toDouble()
                    }
                    val rms = sqrt(energy / winSize).toFloat()
                    if (rms < 0.007f) {
                        // Throttle silence updates to ~6 Hz to save CPU/battery on mobile
                        if (silentHops++ % 7 == 0) {
                            evalJs(String.format(Locale.US, "window.__onNativeTunerPitch && window.__onNativeTunerPitch(0, 0, %.5f);", rms))
                        }
                        continue
                    }
                    silentHops = 0

                    // YIN difference function
                    for (tau in 1..maxTau) {
                        var sum = 0f
                        var i = 0
                        while (i < half) {
                            val d = centered[i] - centered[i + tau]
                            sum += d * d
                            i++
                        }
                        diff[tau] = sum
                    }

                    // Cumulative Mean Normalized Difference (CMNDF)
                    cmndf[0] = 1f
                    var running = 0f
                    for (tau in 1..maxTau) {
                        running += diff[tau]
                        cmndf[tau] = if (running > 0f) (diff[tau] * tau) / running else 1f
                    }

                    var tauEst = -1
                    var t = minTau
                    while (t <= maxTau) {
                        if (cmndf[t] < 0.14f) {
                            while (t + 1 <= maxTau && cmndf[t + 1] < cmndf[t]) t++
                            tauEst = t
                            break
                        }
                        t++
                    }
                    if (tauEst < 0) {
                        var minV = 1f
                        for (k in minTau..maxTau) {
                            if (cmndf[k] < minV) { minV = cmndf[k]; tauEst = k }
                        }
                        if (minV > 0.24f) {
                            evalJs(String.format(Locale.US, "window.__onNativeTunerPitch && window.__onNativeTunerPitch(0, %.3f, %.5f);", 1f - minV, rms))
                            continue
                        }
                    }

                    // Parabolic interpolation around tauEst for sub-sample precision (<0.3 cents)
                    var betterTau = tauEst.toDouble()
                    if (tauEst > 1 && tauEst < maxTau) {
                        val s0 = cmndf[tauEst - 1].toDouble()
                        val s1 = cmndf[tauEst].toDouble()
                        val s2 = cmndf[tauEst + 1].toDouble()
                        val denom = 2.0 * (2.0 * s1 - s2 - s0)
                        if (abs(denom) > 1e-9) {
                            val shift = (s2 - s0) / denom
                            if (abs(shift) < 1.0) betterTau = tauEst + shift
                        }
                    }

                    val freq = sr.toDouble() / betterTau
                    val clarity = (1f - cmndf[tauEst]).coerceIn(0f, 1f)
                    evalJs(String.format(Locale.US, "window.__onNativeTunerPitch && window.__onNativeTunerPitch(%.3f, %.3f, %.5f);", freq, clarity, rms))
                }
            } catch (e: Exception) {
                if (tunerRunning && tunerSessionId.get() == sid) {
                    val msg = e.message ?: "Error de micrófono"
                    evalJs("window.__onNativeTunerStatus && window.__onNativeTunerStatus('error', ${JSONObject.quote(msg)});")
                }
            } finally {
                try { rec.stop() } catch (_: Exception) {}
                try { rec.release() } catch (_: Exception) {}
                if (tunerRecord === rec) tunerRecord = null
                if (tunerSessionId.get() == sid) tunerRunning = false
            }
        }
    }

    private fun evalJs(script: String) {
        runOnUiThread {
            webView.evaluateJavascript(script, null)
        }
    }

    private fun closeBluetooth() {
        try { btOut?.close() } catch (_: Exception) {}
        try { btSocket?.close() } catch (_: Exception) {}
        btOut = null
        btSocket = null
    }

    @SuppressLint("MissingPermission")
    private fun openRfcommWithFallback(adapter: BluetoothAdapter, device: BluetoothDevice): BluetoothSocket {
        try { adapter.cancelDiscovery() } catch (_: Exception) {}
        val errors = mutableListOf<String>()

        // 1. Standard secure SPP
        try {
            val s = device.createRfcommSocketToServiceRecord(sppUuid)
            s.connect()
            return s
        } catch (e: Exception) {
            errors.add("SPP: ${e.message}")
        }

        // 2. Insecure SPP (fixes Samsung/BlueZ strict bonding mismatch)
        try {
            val s = device.createInsecureRfcommSocketToServiceRecord(sppUuid)
            s.connect()
            return s
        } catch (e: Exception) {
            errors.add("SPP-insecure: ${e.message}")
        }

        // 3. Direct RFCOMM channel 14 (matches Linux bt_bridge.py even if SDP cache is stale)
        try {
            val m = device.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
            val s = m.invoke(device, 14) as BluetoothSocket
            s.connect()
            return s
        } catch (e: Exception) {
            errors.add("Ch14: ${e.message}")
        }

        throw IllegalStateException("No se pudo abrir enlace RFCOMM (${errors.lastOrNull() ?: "sin respuesta"}). Verificá que tu PC esté emparejada en Ajustes → Bluetooth.")
    }

    inner class GP200Bridge {

        @JavascriptInterface
        fun haptic() {
            try {
                val vib = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                    vm.defaultVibrator
                } else {
                    @Suppress("DEPRECATION")
                    getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                }
                vib.vibrate(VibrationEffect.createOneShot(16, VibrationEffect.DEFAULT_AMPLITUDE))
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            try {
                val i = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                startActivity(i)
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun openBluetoothSettings() {
            try {
                startActivity(Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS))
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun discoverPc() {
            ioPool.execute {
                val found = JSONArray()
                val seen = HashSet<String>()
                var sock: DatagramSocket? = null
                var mLock: android.net.wifi.WifiManager.MulticastLock? = null
                val localPrefixes = LinkedHashSet<String>()
                try {
                    val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as? android.net.wifi.WifiManager
                    mLock = wm?.createMulticastLock("gp200_discover")?.apply {
                        setReferenceCounted(false)
                        acquire()
                    }
                } catch (_: Exception) {}
                try {
                    sock = DatagramSocket()
                    sock.broadcast = true
                    sock.soTimeout = 1100
                    val msg = "GP200_DISCOVER".toByteArray(Charsets.UTF_8)
                    val targets = LinkedHashSet<InetAddress>()
                    try { targets.add(InetAddress.getByName("255.255.255.255")) } catch (_: Exception) {}
                    try {
                        val ifaces = java.net.NetworkInterface.getNetworkInterfaces()
                        while (ifaces != null && ifaces.hasMoreElements()) {
                            val nif = ifaces.nextElement()
                            if (!nif.isUp || nif.isLoopback) continue
                            for (ia in nif.interfaceAddresses) {
                                val bcast = ia.broadcast
                                if (bcast != null) targets.add(bcast)
                                val addr = ia.address?.hostAddress ?: ""
                                if (addr.count { it == '.' } == 3 && !addr.startsWith("127.")) {
                                    val parts = addr.split(".")
                                    localPrefixes.add("${parts[0]}.${parts[1]}.${parts[2]}")
                                }
                            }
                        }
                    } catch (_: Exception) {}
                    for (t in targets) {
                        try { sock.send(DatagramPacket(msg, msg.size, t, 18421)) } catch (_: Exception) {}
                    }

                    val buf = ByteArray(1024)
                    val endAt = System.currentTimeMillis() + 1200
                    while (System.currentTimeMillis() < endAt) {
                        try {
                            val resp = DatagramPacket(buf, buf.size)
                            sock.receive(resp)
                            val str = String(resp.data, 0, resp.length, Charsets.UTF_8)
                            val obj = JSONObject(str)
                            val ip = resp.address.hostAddress ?: continue
                            if (obj.optString("app") == "gp200-mod-studio" && seen.add(ip)) {
                                obj.put("ip", ip)
                                found.put(obj)
                            }
                        } catch (_: Exception) {
                            break
                        }
                    }
                } catch (_: Exception) {
                } finally {
                    try { sock?.close() } catch (_: Exception) {}
                    try { if (mLock?.isHeld == true) mLock.release() } catch (_: Exception) {}
                }

                // Fallback: fast parallel TCP/HTTP subnet sweep on port 18420 if UDP broadcast was blocked by router/firewall/hotspot
                if (found.length() == 0 && localPrefixes.isNotEmpty()) {
                    val scanPool = Executors.newFixedThreadPool(32)
                    val latch = java.util.concurrent.CountDownLatch(localPrefixes.size * 254)
                    for (prefix in localPrefixes) {
                        for (host in 1..254) {
                            val ip = "$prefix.$host"
                            scanPool.execute {
                                try {
                                    val s = java.net.Socket()
                                    s.connect(java.net.InetSocketAddress(ip, 18420), 220)
                                    s.close()
                                    val conn = URL("http://$ip:18420/api/mobile/version").openConnection() as HttpURLConnection
                                    conn.connectTimeout = 500
                                    conn.readTimeout = 600
                                    if (conn.responseCode == 200) {
                                        val body = conn.inputStream.bufferedReader().readText()
                                        if (body.contains("uiHash") || body.contains("version")) {
                                            synchronized(seen) {
                                                if (seen.add(ip)) {
                                                    val obj = JSONObject()
                                                    obj.put("app", "gp200-mod-studio")
                                                    obj.put("name", "Live Studio PC")
                                                    obj.put("ip", ip)
                                                    obj.put("port", 18420)
                                                    found.put(obj)
                                                }
                                            }
                                        }
                                    }
                                    conn.disconnect()
                                } catch (_: Exception) {
                                } finally {
                                    latch.countDown()
                                }
                            }
                        }
                    }
                    try { latch.await(3200, java.util.concurrent.TimeUnit.MILLISECONDS) } catch (_: Exception) {}
                    try { scanPool.shutdownNow() } catch (_: Exception) {}
                }

                val quoted = JSONObject.quote(found.toString())
                evalJs("window.__onPcDiscovered && window.__onPcDiscovered($quoted);")
            }
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun btListPaired(): String {
            val res = JSONObject()
            val arr = JSONArray()
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
                ) {
                    requestBtPermissionsIfNeeded()
                    res.put("error", "Falta permiso 'Dispositivos cercanos' en Android. Aceptalo y tocá ↻.")
                    res.put("devices", arr)
                    return res.toString()
                }
                val bm = getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
                val adapter = bm.adapter
                if (adapter == null || !adapter.isEnabled) {
                    res.put("error", "Bluetooth apagado en tu teléfono.")
                    res.put("devices", arr)
                    return res.toString()
                }
                for (dev in adapter.bondedDevices) {
                    arr.put(JSONObject().apply {
                        put("name", dev.name ?: dev.address)
                        put("mac", dev.address)
                    })
                }
                res.put("devices", arr)
            } catch (e: Exception) {
                res.put("error", e.message ?: "Error leyendo Bluetooth")
                res.put("devices", arr)
            }
            return res.toString()
        }

        @SuppressLint("MissingPermission")
        @JavascriptInterface
        fun btConnectAsync(mac: String, name: String) {
            ioPool.execute {
                closeBluetooth()
                try {
                    val bm = getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
                    val adapter = bm.adapter ?: throw IllegalStateException("Sin adaptador Bluetooth.")
                    if (!adapter.isEnabled) throw IllegalStateException("Activá el Bluetooth del teléfono.")
                    val device = adapter.getRemoteDevice(mac.trim().uppercase())
                    val socket = openRfcommWithFallback(adapter, device)
                    btSocket = socket
                    btOut = socket.outputStream

                    ioPool.execute {
                        try {
                            val reader = BufferedReader(InputStreamReader(socket.inputStream, Charsets.UTF_8))
                            while (true) {
                                val line = reader.readLine() ?: break
                                if (line.isBlank()) continue
                                val resp = JSONObject(line)
                                val reqId = resp.optInt("id", 0)
                                val status = resp.optInt("status", 200)
                                val data = resp.opt("data")?.toString() ?: "{}"
                                evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, $status, ${JSONObject.quote(data)});")
                            }
                        } catch (_: Exception) {
                        } finally {
                            closeBluetooth()
                            evalJs("window.__onBtState && window.__onBtState(false, 'Bluetooth desconectado');")
                        }
                    }

                    evalJs("window.__onBtConnectResult && window.__onBtConnectResult(true, ${JSONObject.quote(name)});")
                } catch (e: Exception) {
                    closeBluetooth()
                    val msg = e.message ?: "Error al conectar Bluetooth"
                    evalJs("window.__onBtConnectResult && window.__onBtConnectResult(false, ${JSONObject.quote(msg)});")
                }
            }
        }

        @JavascriptInterface
        fun btDisconnect() {
            closeBluetooth()
        }

        @JavascriptInterface
        fun btRequest(reqId: Int, method: String, path: String, pin: String, bodyJson: String) {
            ioPool.execute {
                try {
                    val out = btOut ?: throw IllegalStateException("Bluetooth no conectado")
                    val obj = JSONObject().apply {
                        put("id", reqId)
                        put("method", method)
                        put("path", path)
                        put("pin", pin)
                        if (bodyJson.isNotBlank()) put("body", JSONObject(bodyJson))
                    }
                    val bytes = (obj.toString() + "\n").toByteArray(Charsets.UTF_8)
                    synchronized(btWriteLock) {
                        out.write(bytes)
                        out.flush()
                    }
                } catch (e: Exception) {
                    val err = JSONObject().put("error", e.message ?: "Error Bluetooth").toString()
                    evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, 503, ${JSONObject.quote(err)});")
                }
            }
        }

        /* ---------- DIRECT USB-OTG GP-200 BRIDGE ---------- */
        @JavascriptInterface
        fun usbList(): String = usbMidi.listDevices().toString()

        @JavascriptInterface
        fun usbConnectAsync(devId: Int) {
            ioPool.execute {
                val (ok, msg) = usbMidi.connect(devId)
                evalJs("window.__onUsbConnectResult && window.__onUsbConnectResult($ok, ${JSONObject.quote(msg)});")
            }
        }

        @JavascriptInterface
        fun usbDisconnect() {
            usbMidi.disconnect()
        }

        @JavascriptInterface
        fun usbRequest(reqId: Int, path: String, bodyJson: String) {
            ioPool.execute {
                try {
                    val body = if (bodyJson.isNotBlank()) JSONObject(bodyJson) else JSONObject()
                    val res = usbMidi.handleApi(path, body)
                    evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, 200, ${JSONObject.quote(res.toString())});")
                } catch (e: Exception) {
                    val err = JSONObject().put("error", e.message ?: "Error USB-MIDI GP-200").toString()
                    evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, 500, ${JSONObject.quote(err)});")
                }
            }
        }

        /* ---------- IN-APP OTA UPDATES (INSTANT UI + SELF-UPDATING APK) ---------- */
        @JavascriptInterface
        fun getAppVersionInfo(): String {
            val prefs = getSharedPreferences("gp200_ota", Context.MODE_PRIVATE)
            val vc = currentVersionCode()
            val otaForVc = prefs.getLong("ota_for_vc", -1L)
            val effectiveUiHash = if (otaForVc == vc) (prefs.getString("ui_hash", "") ?: "") else ""
            val cachedApk = File(cacheDir, "update.apk")
            val prefHash = if (cachedApk.exists() && cachedApk.length() > 100_000L) {
                prefs.getString("prefetched_apk_hash", "") ?: ""
            } else ""
            return JSONObject().apply {
                put("versionCode", vc)
                put("versionName", currentVersionName())
                put("uiHash", effectiveUiHash)
                put("apkHash", prefs.getString("apk_hash", "") ?: "")
                put("prefetchedApkHash", prefHash)
            }.toString()
        }

        private fun downloadBytes(urlStr: String, pin: String): ByteArray {
            val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 20000
                if (pin.isNotBlank()) setRequestProperty("X-GP200-Pin", pin)
            }
            try {
                if (conn.responseCode !in 200..299) {
                    throw IllegalStateException("HTTP ${conn.responseCode} descargando $urlStr")
                }
                return conn.inputStream.use { it.readBytes() }
            } finally {
                conn.disconnect()
            }
        }

        @JavascriptInterface
        fun otaUpdateUi(baseUrl: String, pin: String, newUiHash: String) {
            ioPool.execute {
                try {
                    val base = baseUrl.trim().trimEnd('/')
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Descargando nueva interfaz desde tu PC...');")
                    val htmlBytes = downloadBytes("$base/mobile", pin)
                    val pedalBytes = downloadBytes("$base/pedal-art.js", pin)
                    val songbookBytes = downloadBytes("$base/songbook.js", pin)
                    val cloudBytes = try { downloadBytes("$base/cloud-sync.js", pin) } catch (_: Exception) { ByteArray(0) }
                    val iconBytes = downloadBytes("$base/icon.svg", pin)
                    val catBytes = downloadBytes("$base/api/mobile/catalog.js", pin)

                    val htmlFixed = String(htmlBytes, Charsets.UTF_8)
                        .replace("src=\"/icon.svg\"", "src=\"icon.svg\"")
                        .replace("href=\"/icon.svg\"", "href=\"icon.svg\"")
                        .replace("src=\"/pedal-art.js\"", "src=\"pedal-art.js\"")
                        .replace("src=\"/songbook.js\"", "src=\"songbook.js\"")
                        .replace("src=\"/cloud-sync.js\"", "src=\"cloud-sync.js\"")
                        .toByteArray(Charsets.UTF_8)

                    val dir = File(filesDir, "www")
                    if (!dir.exists()) dir.mkdirs()
                    fun writeAtomic(name: String, bytes: ByteArray) {
                        val tmp = File(dir, "$name.tmp")
                        val dst = File(dir, name)
                        tmp.writeBytes(bytes)
                        if (dst.exists()) dst.delete()
                        tmp.renameTo(dst)
                    }
                    if (iconBytes.isNotEmpty()) writeAtomic("icon.svg", iconBytes)
                    writeAtomic("pedal-art.js", pedalBytes)
                    if (songbookBytes.isNotEmpty()) writeAtomic("songbook.js", songbookBytes)
                    if (cloudBytes.isNotEmpty()) writeAtomic("cloud-sync.js", cloudBytes)
                    writeAtomic("catalog.js", catBytes)
                    writeAtomic("mobile.html", htmlFixed)

                    getSharedPreferences("gp200_ota", Context.MODE_PRIVATE).edit()
                        .putString("ui_hash", newUiHash)
                        .putLong("ota_for_vc", currentVersionCode())
                        .apply()

                    evalJs("window.__onOtaStatus && window.__onOtaStatus('ui_done', '¡Interfaz actualizada! Recargando...');")
                    Thread.sleep(350)
                    runOnUiThread { loadAppEntry() }
                } catch (e: Exception) {
                    val msg = e.message ?: "Error actualizando interfaz"
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('error', ${JSONObject.quote(msg)});")
                }
            }
        }

        private fun downloadApkToCache(baseUrl: String, pin: String, newApkHash: String) {
            var conn: HttpURLConnection? = null
            try {
                val base = baseUrl.trim().trimEnd('/')
                conn = (URL("$base/api/mobile/apk").openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 6000
                    readTimeout = 30000
                    if (pin.isNotBlank()) setRequestProperty("X-GP200-Pin", pin)
                }
                if (conn.responseCode !in 200..299) {
                    throw IllegalStateException("No se pudo bajar el APK (HTTP ${conn.responseCode})")
                }
                val tmpFile = File(cacheDir, "update.apk.tmp")
                val outFile = File(cacheDir, "update.apk")
                conn.inputStream.use { inp ->
                    FileOutputStream(tmpFile).use { out ->
                        val buf = ByteArray(16384)
                        while (true) {
                            val r = inp.read(buf)
                            if (r <= 0) break
                            out.write(buf, 0, r)
                        }
                    }
                }
                if (outFile.exists()) outFile.delete()
                tmpFile.renameTo(outFile)
                getSharedPreferences("gp200_ota", Context.MODE_PRIVATE).edit()
                    .putString("prefetched_apk_hash", newApkHash)
                    .apply()
            } finally {
                conn?.disconnect()
            }
        }

        @JavascriptInterface
        fun otaPrefetchApk(baseUrl: String, pin: String, newApkHash: String) {
            ioPool.execute {
                try {
                    val prefs = getSharedPreferences("gp200_ota", Context.MODE_PRIVATE)
                    val outFile = File(cacheDir, "update.apk")
                    val already = outFile.exists() && outFile.length() > 100_000L &&
                        newApkHash.isNotBlank() && prefs.getString("prefetched_apk_hash", "") == newApkHash
                    if (!already) {
                        downloadApkToCache(baseUrl, pin, newApkHash)
                    }
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('apk_prefetched', 'APK descargado en segundo plano · Listo para instalar');")
                } catch (_: Exception) {
                    // Silent background prefetch failure: manual tap will retry cleanly
                }
            }
        }

        @JavascriptInterface
        fun otaInstallApk(baseUrl: String, pin: String, newApkHash: String) {
            ioPool.execute {
                try {
                    val prefs = getSharedPreferences("gp200_ota", Context.MODE_PRIVATE)
                    val outFile = File(cacheDir, "update.apk")
                    val cached = outFile.exists() && outFile.length() > 100_000L &&
                        newApkHash.isNotBlank() && prefs.getString("prefetched_apk_hash", "") == newApkHash
                    if (!cached) {
                        evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Descargando GP200-Mod-Studio.apk desde tu PC...');")
                        downloadApkToCache(baseUrl, pin, newApkHash)
                    }

                    prefs.edit().putString("apk_hash", newApkHash).apply()

                    runOnUiThread {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
                            evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Activá permiso para instalar actualizaciones y volvé a tocar Actualizar APK.');")
                            val permIntent = Intent(
                                android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:$packageName")
                            )
                            startActivity(permIntent)
                            return@runOnUiThread
                        }
                        val installIntent = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(ApkFileProvider.UPDATE_URI, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(installIntent)
                        evalJs("window.__onOtaStatus && window.__onOtaStatus('apk_ready', 'Instalador abierto. Tocá Actualizar.');")
                    }
                } catch (e: Exception) {
                    val msg = e.message ?: "Error descargando APK"
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('error', ${JSONObject.quote(msg)});")
                }
            }
        }

        @JavascriptInterface
        fun otaUpdateUiFromCloud(rawBaseUrl: String, newUiHash: String) {
            ioPool.execute {
                try {
                    val base = rawBaseUrl.trim().trimEnd('/')
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Descargando interfaz desde la nube (sin PC)...');")
                    val htmlBytes = downloadBytes("$base/web/mobile.html", "")
                    val pedalBytes = downloadBytes("$base/web/pedal-art.js", "")
                    val songbookBytes = try { downloadBytes("$base/web/songbook.js", "") } catch (_: Exception) { ByteArray(0) }
                    val cloudBytes = try { downloadBytes("$base/web/cloud-sync.js", "") } catch (_: Exception) { ByteArray(0) }
                    val iconBytes = try { downloadBytes("$base/web/icon.svg", "") } catch (_: Exception) { ByteArray(0) }
                    val catBytes = try {
                        downloadBytes("$base/android-app/app/src/main/assets/www/catalog.js", "")
                    } catch (_: Exception) {
                        assets.open("www/catalog.js").use { it.readBytes() }
                    }

                    val htmlFixed = String(htmlBytes, Charsets.UTF_8)
                        .replace("src=\"/icon.svg\"", "src=\"icon.svg\"")
                        .replace("href=\"/icon.svg\"", "href=\"icon.svg\"")
                        .replace("src=\"/pedal-art.js\"", "src=\"pedal-art.js\"")
                        .replace("src=\"/songbook.js\"", "src=\"songbook.js\"")
                        .replace("src=\"/cloud-sync.js\"", "src=\"cloud-sync.js\"")
                        .toByteArray(Charsets.UTF_8)

                    val dir = File(filesDir, "www")
                    if (!dir.exists()) dir.mkdirs()
                    fun writeAtomic(name: String, bytes: ByteArray) {
                        val tmp = File(dir, "$name.tmp")
                        val dst = File(dir, name)
                        tmp.writeBytes(bytes)
                        if (dst.exists()) dst.delete()
                        tmp.renameTo(dst)
                    }
                    if (iconBytes.isNotEmpty()) writeAtomic("icon.svg", iconBytes)
                    writeAtomic("pedal-art.js", pedalBytes)
                    if (songbookBytes.isNotEmpty()) writeAtomic("songbook.js", songbookBytes)
                    if (cloudBytes.isNotEmpty()) writeAtomic("cloud-sync.js", cloudBytes)
                    writeAtomic("catalog.js", catBytes)
                    writeAtomic("mobile.html", htmlFixed)

                    getSharedPreferences("gp200_ota", Context.MODE_PRIVATE).edit()
                        .putString("ui_hash", newUiHash)
                        .putLong("ota_for_vc", currentVersionCode())
                        .apply()

                    evalJs("window.__onOtaStatus && window.__onOtaStatus('ui_done', '¡Interfaz actualizada desde la nube! Recargando...');")
                    Thread.sleep(350)
                    runOnUiThread { loadAppEntry() }
                } catch (e: Exception) {
                    val msg = e.message ?: "Error actualizando desde la nube"
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('error', ${JSONObject.quote(msg)});")
                }
            }
        }

        @JavascriptInterface
        fun otaInstallApkFromUrl(apkUrl: String, newApkHash: String) {
            ioPool.execute {
                var conn: HttpURLConnection? = null
                try {
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Descargando APK desde la nube...');")
                    conn = (URL(apkUrl.trim()).openConnection() as HttpURLConnection).apply {
                        requestMethod = "GET"
                        instanceFollowRedirects = true
                        useCaches = false
                        setRequestProperty("Cache-Control", "no-cache, no-store, must-revalidate")
                        setRequestProperty("Pragma", "no-cache")
                        connectTimeout = 8000
                        readTimeout = 45000
                    }
                    if (conn.responseCode !in 200..299) {
                        throw IllegalStateException("No se pudo bajar el APK de la nube (HTTP ${conn.responseCode})")
                    }
                    val tmpFile = File(cacheDir, "update.apk.tmp")
                    val outFile = File(cacheDir, "update.apk")
                    if (tmpFile.exists()) tmpFile.delete()
                    if (outFile.exists()) outFile.delete()
                    conn.inputStream.use { inp ->
                        FileOutputStream(tmpFile).use { out ->
                            val buf = ByteArray(16384)
                            while (true) {
                                val r = inp.read(buf)
                                if (r <= 0) break
                                out.write(buf, 0, r)
                            }
                        }
                    }
                    if (outFile.exists()) outFile.delete()
                    tmpFile.renameTo(outFile)
                    val prefs = getSharedPreferences("gp200_ota", Context.MODE_PRIVATE)
                    prefs.edit()
                        .putString("prefetched_apk_hash", newApkHash)
                        .putString("apk_hash", newApkHash)
                        .apply()
                    runOnUiThread {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
                            evalJs("window.__onOtaStatus && window.__onOtaStatus('progress', 'Activá permiso para instalar actualizaciones y volvé a tocar Actualizar APK.');")
                            startActivity(Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                            return@runOnUiThread
                        }
                        val installIntent = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(ApkFileProvider.UPDATE_URI, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(installIntent)
                        evalJs("window.__onOtaStatus && window.__onOtaStatus('apk_ready', 'Instalador abierto. Tocá Actualizar.');")
                    }
                } catch (e: Exception) {
                    val msg = e.message ?: "Error descargando APK desde la nube"
                    evalJs("window.__onOtaStatus && window.__onOtaStatus('error', ${JSONObject.quote(msg)});")
                } finally {
                    conn?.disconnect()
                }
            }
        }

        @JavascriptInterface
        fun openSongWebBrowser(query: String, autoImport: Boolean) {
            this@MainActivity.openSongWebBrowser(query, autoImport)
        }

        @JavascriptInterface
        fun startNativeTuner() {
            this@MainActivity.startNativeTunerInternal()
        }

        @JavascriptInterface
        fun stopNativeTuner() {
            this@MainActivity.stopNativeTunerInternal()
        }

        @JavascriptInterface
        fun shareTextFile(filename: String, mime: String, content: String): Boolean {
            return try {
                val safe = filename.replace(Regex("[^A-Za-z0-9._\\- ]"), "_").trim().ifEmpty { "export.txt" }
                val dir = File(cacheDir, "exports")
                if (!dir.exists()) dir.mkdirs()
                val outFile = File(dir, safe)
                outFile.writeText(content, Charsets.UTF_8)
                val uri = ApkFileProvider.exportUri(safe)
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = if (mime.isNotBlank()) mime else "text/plain"
                    putExtra(Intent.EXTRA_STREAM, uri)
                    putExtra(Intent.EXTRA_SUBJECT, safe)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runOnUiThread {
                    startActivity(Intent.createChooser(sendIntent, "Guardar / Compartir $safe"))
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        /* ---------- NATIVE HTTP PROXY (LAN WI-FI) ---------- */
        @JavascriptInterface
        fun httpRequest(reqId: Int, urlStr: String, method: String, pin: String, bodyJson: String) {
            ioPool.execute {
                var conn: HttpURLConnection? = null
                try {
                    conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                        requestMethod = method
                        connectTimeout = 5000
                        readTimeout = 10000
                        setRequestProperty("Content-Type", "application/json")
                        if (pin.isNotBlank()) setRequestProperty("X-GP200-Pin", pin)
                        if (method == "POST") {
                            doOutput = true
                            val payload = if (bodyJson.isNotBlank()) bodyJson else "{}"
                            outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }
                        }
                    }
                    val code = conn.responseCode
                    val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                    val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: "{}"
                    evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, $code, ${JSONObject.quote(text)});")
                } catch (e: Exception) {
                    val err = JSONObject().put("error", e.message ?: "PC inalcanzable").toString()
                    evalJs("window.__onNativeResponse && window.__onNativeResponse($reqId, 503, ${JSONObject.quote(err)});")
                } finally {
                    conn?.disconnect()
                }
            }
        }
    }
}
