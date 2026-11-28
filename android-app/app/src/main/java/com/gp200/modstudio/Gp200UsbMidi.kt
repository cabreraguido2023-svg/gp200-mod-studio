package com.gp200.modstudio

import android.content.Context
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiInputPort
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Direct USB-OTG MIDI driver for Valeton GP-200 on Android (no PC required!).
 * Implements the exact Valeton GP-200 nibble-encoded SysEx TLV protocol.
 */
class Gp200UsbMidi(private val context: Context) {

    companion object {
        private val MAGIC = byteArrayOf(0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32)
    }

    private val midiManager: MidiManager? = context.getSystemService(Context.MIDI_SERVICE) as? MidiManager
    private val mainHandler = Handler(Looper.getMainLooper())
    private val ioLock = Any()

    @Volatile private var midiDevice: MidiDevice? = null
    @Volatile private var inPort: MidiInputPort? = null
    @Volatile private var outPort: MidiOutputPort? = null
    @Volatile var connectedName: String = ""
        private set

    // SysEx RX stream & chunk reassembler
    private val rxLock = Object()
    private var inSysex = false
    private val sysexBuf = ByteArrayOutputStream(1024)
    private var asmCmd = -1
    private var asmTotal = 0
    private var asmBuf: ByteArray? = null
    private var asmReceived = 0
    private var lastCompletedCmd = -1
    private var lastCompletedPayload: ByteArray? = null

    // Cached active preset mirror for fast writes
    private var activeSlot = 0
    private var activeTempo = 120
    private var activeVol = 50
    private var activeName = "GP-200 USB"
    private var activeChainRaw = ByteArray(16).apply {
        this[2] = 5; this[3] = 7
        for (i in 0 until 11) this[4 + i] = i.toByte()
    }
    private val activeCodes = IntArray(11)
    private val activeEnabled = BooleanArray(11)
    private val activeParams = Array(11) { FloatArray(15) }

    val isConnected: Boolean
        get() = inPort != null && outPort != null

    fun listDevices(): JSONArray {
        val arr = JSONArray()
        val mgr = midiManager ?: return arr
        @Suppress("DEPRECATION")
        val infos = mgr.devices
        for (info in infos) {
            val props = info.properties
            val name = props.getString(MidiDeviceInfo.PROPERTY_NAME)
                ?: props.getString(MidiDeviceInfo.PROPERTY_PRODUCT)
                ?: "USB MIDI #${info.id}"
            val isGp = name.contains("GP-200", true) || name.contains("GP200", true) || name.contains("VALETON", true)
            if (info.inputPortCount > 0 && info.outputPortCount > 0) {
                arr.put(JSONObject().apply {
                    put("id", info.id)
                    put("name", name)
                    put("isGp200", isGp)
                })
            }
        }
        return arr
    }

    fun connect(preferredId: Int = -1): Pair<Boolean, String> {
        disconnect()
        val mgr = midiManager ?: return false to "Este Android no soporta MIDI por USB."
        @Suppress("DEPRECATION")
        val infos = mgr.devices.filter { it.inputPortCount > 0 && it.outputPortCount > 0 }
        if (infos.isEmpty()) {
            return false to "No se detectó la GP-200 por USB-C OTG. Conectá el cable USB-C a la pedalera y volvé a intentar."
        }
        val target = infos.firstOrNull { it.id == preferredId }
            ?: infos.firstOrNull {
                val n = (it.properties.getString(MidiDeviceInfo.PROPERTY_NAME) ?: "") +
                    (it.properties.getString(MidiDeviceInfo.PROPERTY_PRODUCT) ?: "")
                n.contains("GP-200", true) || n.contains("GP200", true) || n.contains("VALETON", true)
            }
            ?: infos.first()

        val latch = CountDownLatch(1)
        var opened: MidiDevice? = null
        mgr.openDevice(target, { dev ->
            opened = dev
            latch.countDown()
        }, mainHandler)

        if (!latch.await(4, TimeUnit.SECONDS) || opened == null) {
            return false to "No se pudo abrir el puerto USB-MIDI de la GP-200."
        }

        val dev = opened!!
        val inp = dev.openInputPort(0)
        val outp = dev.openOutputPort(0)
        if (inp == null || outp == null) {
            try { inp?.close() } catch (_: Exception) {}
            try { outp?.close() } catch (_: Exception) {}
            try { dev.close() } catch (_: Exception) {}
            return false to "Puerto MIDI ocupado en la GP-200."
        }

        outp.connect(object : MidiReceiver() {
            override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
                feedMidiBytes(msg, offset, count)
            }
        })

        midiDevice = dev
        inPort = inp
        outPort = outp
        connectedName = target.properties.getString(MidiDeviceInfo.PROPERTY_NAME)
            ?: target.properties.getString(MidiDeviceInfo.PROPERTY_PRODUCT)
            ?: "Valeton GP-200 USB"

        return true to "Conectado directo por USB a $connectedName"
    }

    fun disconnect() {
        try { outPort?.close() } catch (_: Exception) {}
        try { inPort?.close() } catch (_: Exception) {}
        try { midiDevice?.close() } catch (_: Exception) {}
        outPort = null
        inPort = null
        midiDevice = null
        connectedName = ""
    }

    private fun feedMidiBytes(data: ByteArray, offset: Int, count: Int) {
        for (i in offset until (offset + count)) {
            val b = data[i].toInt() and 0xFF
            if (b == 0xF0) {
                sysexBuf.reset()
                sysexBuf.write(b)
                inSysex = true
            } else if (inSysex) {
                if (b == 0xF7) {
                    sysexBuf.write(b)
                    inSysex = false
                    handleSysexFrame(sysexBuf.toByteArray())
                } else if (b < 0x80) {
                    sysexBuf.write(b)
                } else {
                    inSysex = false
                }
            }
        }
    }

    private fun handleSysexFrame(frame: ByteArray) {
        if (frame.size < 14 || frame[0] != 0xF0.toByte() || frame[frame.size - 1] != 0xF7.toByte()) return
        for (i in MAGIC.indices) {
            if (frame[1 + i] != MAGIC[i]) return
        }
        val cmd = frame[8].toInt() and 0x7F
        val total = (frame[9].toInt() and 0x7F) + 128 * (frame[10].toInt() and 0x7F)
        val off = (frame[11].toInt() and 0x7F) + 128 * (frame[12].toInt() and 0x7F)
        val nibLen = frame.size - 14
        if (nibLen <= 0 || nibLen % 2 != 0 || total <= 0) return
        val byteLen = nibLen / 2
        if (off + byteLen > total) return

        val chunk = ByteArray(byteLen)
        for (i in 0 until byteLen) {
            val hi = frame[13 + 2 * i].toInt() and 0x0F
            val lo = frame[14 + 2 * i].toInt() and 0x0F
            chunk[i] = ((hi shl 4) or lo).toByte()
        }

        synchronized(rxLock) {
            if (off == 0 || asmBuf == null || asmCmd != cmd || asmTotal != total) {
                asmCmd = cmd
                asmTotal = total
                asmBuf = ByteArray(total)
                asmReceived = 0
            }
            System.arraycopy(chunk, 0, asmBuf!!, off, byteLen)
            asmReceived += byteLen
            if (off + byteLen >= total) {
                lastCompletedCmd = cmd
                lastCompletedPayload = asmBuf!!.copyOf()
                asmBuf = null
                rxLock.notifyAll()
            }
        }
    }

    private fun encodeFrames(cmd: Int, records: List<Pair<Int, ByteArray>>): List<ByteArray> {
        val payload = ByteArrayOutputStream()
        for ((rtype, v) in records) {
            val hdr = ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN)
                .putShort(rtype.toShort()).putShort(v.size.toShort()).array()
            payload.write(hdr)
            payload.write(v)
        }
        val all = payload.toByteArray()
        val total = all.size
        val frames = mutableListOf<ByteArray>()
        var off = 0
        while (off < total) {
            val end = minOf(total, off + 183)
            val chunkLen = end - off
            val out = ByteArray(14 + chunkLen * 2)
            out[0] = 0xF0.toByte()
            System.arraycopy(MAGIC, 0, out, 1, MAGIC.size)
            out[8] = (cmd and 0x7F).toByte()
            out[9] = (total and 0x7F).toByte()
            out[10] = ((total shr 7) and 0x7F).toByte()
            out[11] = (off and 0x7F).toByte()
            out[12] = ((off shr 7) and 0x7F).toByte()
            for (i in 0 until chunkLen) {
                val b = all[off + i].toInt() and 0xFF
                out[13 + 2 * i] = (b shr 4).toByte()
                out[14 + 2 * i] = (b and 0x0F).toByte()
            }
            out[out.size - 1] = 0xF7.toByte()
            frames.add(out)
            off = end
        }
        return frames
    }

    private fun sendFrames(frames: List<ByteArray>) {
        val inp = inPort ?: throw IllegalStateException("GP-200 USB no conectada.")
        for (f in frames) {
            inp.send(f, 0, f.size)
            if (frames.size > 1) Thread.sleep(10)
        }
    }

    private fun writeRecords(records: List<Pair<Int, ByteArray>>) {
        sendFrames(encodeFrames(0x12, records))
    }

    private fun readActivePresetRaw(): ByteArray {
        val reqPayload = ByteBuffer.allocate(16).order(ByteOrder.LITTLE_ENDIAN)
            .putShort(0).putShort(4).putShort(0).putShort(0)
            .putShort(1).putShort(4).putShort(0xFFFF.toShort()).putShort(0)
            .array()
        val frame = ByteArray(14 + reqPayload.size * 2)
        frame[0] = 0xF0.toByte()
        System.arraycopy(MAGIC, 0, frame, 1, MAGIC.size)
        frame[8] = 0x11
        frame[9] = reqPayload.size.toByte()
        frame[10] = 0; frame[11] = 0; frame[12] = 0
        for (i in reqPayload.indices) {
            val b = reqPayload[i].toInt() and 0xFF
            frame[13 + 2 * i] = (b shr 4).toByte()
            frame[14 + 2 * i] = (b and 0x0F).toByte()
        }
        frame[frame.size - 1] = 0xF7.toByte()

        synchronized(rxLock) {
            lastCompletedPayload = null
            lastCompletedCmd = -1
        }
        sendFrames(listOf(frame))

        val deadline = System.currentTimeMillis() + 2800
        synchronized(rxLock) {
            while (true) {
                val p = lastCompletedPayload
                if (p != null && lastCompletedCmd == 0x12 && p.size >= 100) {
                    return p
                }
                if (p != null) {
                    // Discard short status/notify frames while waiting for full preset snapshot
                    lastCompletedPayload = null
                    lastCompletedCmd = -1
                }
                val rem = deadline - System.currentTimeMillis()
                if (rem <= 0) break
                rxLock.wait(rem)
            }
            return lastCompletedPayload ?: throw IllegalStateException("La GP-200 no respondió por USB-MIDI.")
        }
    }

    private fun parseAndBuildState(raw: ByteArray): JSONObject {
        var at = 0
        while (at + 4 <= raw.size) {
            val bb = ByteBuffer.wrap(raw, at, 4).order(ByteOrder.LITTLE_ENDIAN)
            val rtype = bb.short.toInt() and 0xFFFF
            val sz = bb.short.toInt() and 0xFFFF
            at += 4
            if (at + sz > raw.size) break
            val v = raw.copyOfRange(at, at + sz)
            at += sz

            when (rtype) {
                2 -> if (v.size >= 32) {
                    val b = ByteBuffer.wrap(v).order(ByteOrder.LITTLE_ENDIAN)
                    activeSlot = b.getShort(0).toInt() and 0xFF
                    activeTempo = b.getShort(2).toInt() and 0xFFFF
                    activeVol = b.getShort(4).toInt() and 0xFFFF
                    val nameBytes = v.copyOfRange(16, minOf(32, v.size))
                    val zero = nameBytes.indexOf(0.toByte())
                    val clean = if (zero >= 0) nameBytes.copyOfRange(0, zero) else nameBytes
                    activeName = String(clean, Charsets.US_ASCII).trim().ifEmpty { "Preset ${activeSlot + 1}" }
                }
                8 -> if (v.size >= 16) {
                    activeChainRaw = v.copyOfRange(0, 16)
                }
                20 -> if (v.size >= 68) {
                    val mod = v[0].toInt() and 0xFF
                    if (mod in 0..10) {
                        activeEnabled[mod] = (v[1].toInt() and 0xFF) != 0
                        val b = ByteBuffer.wrap(v).order(ByteOrder.LITTLE_ENDIAN)
                        activeCodes[mod] = b.getInt(4)
                        for (s in 0 until 15) {
                            activeParams[mod][s] = b.getFloat(8 + s * 4)
                        }
                    }
                }
            }
        }
        return currentStateJson()
    }

    private fun slotLabel(s: Int): String {
        val bank = (s / 4) + 1
        val letter = ('A'.code + (s % 4)).toChar()
        return "%02d-%c".format(bank, letter)
    }

    fun currentStateJson(): JSONObject {
        val chainArr = JSONArray()
        for (i in 0 until 11) chainArr.put(activeChainRaw[4 + i].toInt() and 0xFF)
        val effectsArr = JSONArray()
        for (m in 0 until 11) {
            val code = activeCodes[m]
            val pArr = JSONArray()
            for (s in 0 until 15) pArr.put(activeParams[m][s].toDouble())
            effectsArr.put(JSONObject().apply {
                put("module", m)
                put("enabled", activeEnabled[m])
                put("code", code.toLong() and 0xFFFFFFFFL)
                put("parameters", pArr)
            })
        }
        return JSONObject().apply {
            put("connected", isConnected)
            put("usbDirect", true)
            put("deviceName", connectedName)
            put("preset", JSONObject().apply {
                put("index", activeSlot)
                put("position", slotLabel(activeSlot))
                put("name", activeName)
                put("tempo", activeTempo)
                put("volume", activeVol)
                put("chain", chainArr)
                put("effects", effectsArr)
            })
            put("scenes", JSONObject().apply {
                put("enabled", false)
                put("activeScene", "BASE")
            })
        }
    }

    fun handleApi(path: String, body: JSONObject): JSONObject = synchronized(ioLock) {
        if (!isConnected) throw IllegalStateException("GP-200 USB no conectada.")
        return@synchronized when (path) {
            "/api/state" -> parseAndBuildState(readActivePresetRaw())
            "/api/preset/select" -> {
                val slot = body.getInt("slot").coerceIn(0, 255)
                val v = ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putShort(0).putShort(slot.toShort()).array()
                writeRecords(listOf(0x1008 to v))
                Thread.sleep(160)
                parseAndBuildState(readActivePresetRaw())
            }
            "/api/effect/bypass" -> {
                val mod = body.getInt("module").coerceIn(0, 10)
                val en = body.getBoolean("enabled")
                val v = byteArrayOf(mod.toByte(), if (en) 1 else 0, 0, 0)
                writeRecords(listOf(0 to ByteArray(4), 0x15 to v))
                activeEnabled[mod] = en
                currentStateJson()
            }
            "/api/effect/param" -> {
                val mod = body.getInt("module").coerceIn(0, 10)
                val slot = body.getInt("slot").coerceIn(0, 14)
                val value = body.getDouble("value").toFloat()
                val code = if (body.has("code")) body.getLong("code").toInt() else activeCodes[mod]
                val v = ByteBuffer.allocate(12).order(ByteOrder.LITTLE_ENDIAN)
                    .put(mod.toByte()).put(slot.toByte()).putShort(0).putInt(code).putFloat(value).array()
                writeRecords(listOf(0 to ByteArray(4), 5 to v))
                activeParams[mod][slot] = value
                JSONObject().put("ok", true)
            }
            "/api/effect/algorithm" -> {
                val mod = body.getInt("module").coerceIn(0, 10)
                val code = body.getLong("code").toInt()
                val v = ByteBuffer.allocate(8).order(ByteOrder.LITTLE_ENDIAN)
                    .put(mod.toByte()).put(0).putShort(0).putInt(code).array()
                writeRecords(listOf(0 to ByteArray(4), 0x16 to v))
                Thread.sleep(120)
                parseAndBuildState(readActivePresetRaw())
            }
            "/api/chain/order" -> {
                val arr = body.getJSONArray("order")
                if (arr.length() == 11) {
                    val rec = activeChainRaw.copyOf()
                    for (i in 0 until 11) rec[4 + i] = arr.getInt(i).toByte()
                    writeRecords(listOf(0 to ByteArray(4), 8 to rec))
                    activeChainRaw = rec
                }
                currentStateJson()
            }
            "/api/preset/general" -> {
                if (body.has("name")) {
                    val nm = body.getString("name").trim().take(16)
                    val v = ByteArray(20)
                    ByteBuffer.wrap(v).order(ByteOrder.LITTLE_ENDIAN).putShort(0, activeSlot.toShort())
                    val nb = nm.toByteArray(Charsets.US_ASCII)
                    System.arraycopy(nb, 0, v, 4, minOf(16, nb.size))
                    writeRecords(listOf(0 to ByteArray(4), 7 to v))
                    activeName = nm
                }
                if (body.has("volume")) {
                    val vol = body.getInt("volume").coerceIn(0, 100)
                    val v = ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putShort(0).putShort(vol.toShort()).array()
                    writeRecords(listOf(0 to ByteArray(4), 6 to v))
                    activeVol = vol
                }
                if (body.has("tempo")) {
                    val bpm = body.getInt("tempo").coerceIn(40, 250)
                    val v = ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putShort(1).putShort(bpm.toShort()).array()
                    writeRecords(listOf(0 to ByteArray(4), 6 to v))
                    activeTempo = bpm
                }
                currentStateJson()
            }
            "/api/preset/save" -> {
                val slot = body.optInt("slot", activeSlot).coerceIn(0, 255)
                val nm = body.optString("name", activeName).trim().take(16).ifEmpty { "Preset" }
                val v = ByteArray(20)
                ByteBuffer.wrap(v).order(ByteOrder.LITTLE_ENDIAN).putShort(0, slot.toShort())
                val nb = nm.toByteArray(Charsets.US_ASCII)
                System.arraycopy(nb, 0, v, 4, minOf(16, nb.size))
                writeRecords(listOf(0x2003 to v))
                Thread.sleep(220)
                parseAndBuildState(readActivePresetRaw())
            }
            else -> JSONObject().put("ok", true)
        }
    }
}
