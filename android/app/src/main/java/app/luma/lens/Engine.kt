package app.luma.lens

import android.graphics.Bitmap
import com.google.mlkit.nl.languageid.LanguageIdentification
import com.google.mlkit.nl.translate.*
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.tasks.await

class Engine {
    private val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    private val detector = LanguageIdentification.getClient()
    private var translator: Translator? = null
    private var pair = ""
    private var previous = ""
    private var candidate = ""
    private val cache = linkedMapOf<Caption, String>()

    suspend fun read(bitmap: Bitmap): String =
        reader.process(InputImage.fromBitmap(bitmap, 0)).await().text

    suspend fun translate(text: String, source: String, target: String): Caption {
        val language = if (source != "auto") source else {
            val guess = TranslateLanguage.fromLanguageTag(detector.identifyLanguage(text).await())
            if (guess != null && (previous.isEmpty() || guess == candidate)) previous = guess
            candidate = guess.orEmpty()
            previous.ifEmpty { error("Select a source language") }
        }
        val key = Caption(language, target, text)
        if (language == target) return key
        cache[key]?.let { return key.copy(text = it) }
        if (pair != "$language-$target") {
            translator?.close()
            translator = Translation.getClient(TranslatorOptions.Builder()
                .setSourceLanguage(language).setTargetLanguage(target).build())
            pair = "$language-$target"
        }
        val client = requireNotNull(translator)
        client.downloadModelIfNeeded().await()
        val result = client.translate(text).await()
        if (cache.size >= 48) cache.remove(cache.keys.first())
        cache[key] = result
        return key.copy(text = result)
    }

    fun close() {
        cache.clear()
        reader.close()
        detector.close()
        translator?.close()
    }
}
