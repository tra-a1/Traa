package com.traai.app

import android.app.Application
import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.concurrent.TimeUnit

data class ChatMessage(
    val id: Long = System.nanoTime(),
    val role: String,
    val content: String
)

class ChatViewModel(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("tra_ai_prefs", Context.MODE_PRIVATE)
    private val client = OkHttpClient.Builder()
        .readTimeout(60, TimeUnit.SECONDS)
        .connectTimeout(15, TimeUnit.SECONDS)
        .build()

    val messages = mutableStateListOf<ChatMessage>()
    var isStreaming by mutableStateOf(false)
        private set
    var isDarkTheme by mutableStateOf(prefs.getBoolean("dark_theme", false))
        private set
    var serverUrl by mutableStateOf(prefs.getString("server_url", "https://traa.cc.cd") ?: "https://traa.cc.cd")
        private set
    var errorMessage by mutableStateOf<String?>(null)
        private set

    private var streamJob: Job? = null

    init {
        loadHistory()
    }

    fun toggleTheme() {
        isDarkTheme = !isDarkTheme
        prefs.edit().putBoolean("dark_theme", isDarkTheme).apply()
    }

    fun updateServerUrl(url: String) {
        val cleaned = url.trim().trimEnd('/')
        if (cleaned.isNotEmpty()) {
            serverUrl = cleaned
            prefs.edit().putString("server_url", cleaned).apply()
        }
    }

    fun clearHistory() {
        stopStreaming()
        messages.clear()
        saveHistory()
    }

    fun stopStreaming() {
        streamJob?.cancel()
        streamJob = null
        isStreaming = false
    }

    fun sendMessage(text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty() || isStreaming) return
        errorMessage = null
        messages.add(ChatMessage(role = "user", content = trimmed))
        saveHistory()
        startStreaming()
    }

    fun regenerateLast() {
        if (isStreaming || messages.isEmpty()) return
        if (messages.last().role == "assistant") {
            messages.removeAt(messages.lastIndex)
        }
        if (messages.any { it.role == "user" }) {
            errorMessage = null
            startStreaming()
        }
    }

    private fun startStreaming() {
        isStreaming = true
        val assistantMsg = ChatMessage(role = "assistant", content = "")
        messages.add(assistantMsg)
        val assistantIndex = messages.lastIndex

        streamJob = viewModelScope.launch(Dispatchers.IO) {
            try {
                val payload = JSONObject().apply {
                    val arr = JSONArray()
                    messages.dropLast(1).takeLast(100).forEach { m ->
                        arr.put(JSONObject().apply {
                            put("role", m.role)
                            put("content", m.content)
                        })
                    }
                    put("messages", arr)
                }

                val req = Request.Builder()
                    .url("$serverUrl/api/chat")
                    .post(payload.toString().toRequestBody("application/json".toMediaType()))
                    .build()

                client.newCall(req).execute().use { resp ->
                    if (!resp.isSuccessful) {
                        val errBody = resp.body?.string().orEmpty()
                        val msg = try {
                            JSONObject(errBody).optString("error", "HTTP ${resp.code}")
                        } catch (_: Exception) {
                            "HTTP ${resp.code}"
                        }
                        withContext(Dispatchers.Main) {
                            errorMessage = msg
                            if (messages.getOrNull(assistantIndex)?.content.isNullOrEmpty()) {
                                messages.removeAt(assistantIndex)
                            }
                        }
                        return@use
                    }

                    val bodyStream = resp.body?.byteStream() ?: return@use
                    val reader = BufferedReader(InputStreamReader(bodyStream, Charsets.UTF_8))
                    val buf = CharArray(512)
                    val acc = StringBuilder()
                    while (true) {
                        val read = reader.read(buf)
                        if (read == -1) break
                        acc.append(buf, 0, read)
                        val current = acc.toString()
                        withContext(Dispatchers.Main) {
                            if (assistantIndex < messages.size) {
                                messages[assistantIndex] = messages[assistantIndex].copy(content = current)
                            }
                        }
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    errorMessage = e.message ?: "Network error"
                }
            } finally {
                withContext(Dispatchers.Main) {
                    isStreaming = false
                    saveHistory()
                }
            }
        }
    }

    private fun saveHistory() {
        val arr = JSONArray()
        messages.takeLast(100).forEach { m ->
            arr.put(JSONObject().apply {
                put("role", m.role)
                put("content", m.content)
            })
        }
        prefs.edit().putString("history", arr.toString()).apply()
    }

    private fun loadHistory() {
        val raw = prefs.getString("history", null) ?: return
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                messages.add(ChatMessage(role = o.getString("role"), content = o.getString("content")))
            }
        } catch (_: Exception) {
        }
    }
}
