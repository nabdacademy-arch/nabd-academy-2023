package com.mohammedai.language

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import java.util.Locale

private val Navy = Color(0xFF101B30)
private val Royal = Color(0xFF2457A6)
private val Cyan = Color(0xFF39B9D9)
private val Gold = Color(0xFFF0BD68)
private val Canvas = Color(0xFFF4F6FA)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MohammedAiApp() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MohammedAiApp() {
    var tab by remember { mutableStateOf("home") }
    var language by remember { mutableStateOf("ru") }
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Royal, secondary = Cyan, tertiary = Gold,
            background = Canvas, surface = Color.White
        )
    ) {
        Scaffold(
            containerColor = Canvas,
            topBar = {
                TopAppBar(
                    title = {
                        Column {
                            Text("MOHAMMED AI", fontWeight = FontWeight.ExtraBold, color = Navy, letterSpacing = 1.sp)
                            Text("LEARN WITHOUT LIMITS", fontSize = 9.sp, color = Royal, letterSpacing = 1.5.sp)
                        }
                    },
                    actions = { Text("محمد خالد العرجا", modifier = Modifier.padding(end = 14.dp), color = Navy, fontSize = 11.sp) },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Canvas)
                )
            },
            bottomBar = {
                NavigationBar(containerColor = Color.White) {
                    val destinations = listOf(
                        Triple("home", "الرئيسية", Icons.Default.Home),
                        Triple("learn", "التعلّم", Icons.Default.MenuBook),
                        Triple("tutor", "المدرّس", Icons.Default.RecordVoiceOver),
                        Triple("dictionary", "القاموس", Icons.Default.Translate),
                        Triple("profile", "تقدمي", Icons.Default.Insights)
                    )
                    destinations.forEach { (key, label, icon) ->
                        NavigationBarItem(
                            selected = tab == key,
                            onClick = { tab = key },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label, fontSize = 10.sp) }
                        )
                    }
                }
            }
        ) { padding ->
            CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Rtl) {
                Box(Modifier.fillMaxSize().padding(padding)) {
                    when (tab) {
                        "home" -> HomeScreen(language, { language = it }, { tab = "tutor" })
                        "learn" -> LessonsScreen(language)
                        "tutor" -> TutorScreen(language)
                        "dictionary" -> DictionaryScreen()
                        else -> ProfileScreen()
                    }
                }
            }
        }
    }
}

@Composable
private fun HomeScreen(language: String, onLanguage: (String) -> Unit, onStart: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Card(colors = CardDefaults.cardColors(containerColor = Navy), shape = RoundedCornerShape(26.dp)) {
                Column(Modifier.fillMaxWidth().padding(22.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("مرحباً محمد 👋", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                    Text("رحلتك نحو إتقان اللغات تبدأ من هنا.", color = Color.White.copy(alpha = .82f))
                    Text("مدرّسك الشخصي للروسية والإنجليزية", color = Gold, fontWeight = FontWeight.SemiBold)
                    Button(onClick = onStart, colors = ButtonDefaults.buttonColors(containerColor = Royal)) {
                        Icon(Icons.Default.Mic, null); Spacer(Modifier.width(8.dp)); Text("ابدأ المحادثة")
                    }
                }
            }
        }
        item { Text("اختر لغة التعلّم", color = Navy, fontSize = 19.sp, fontWeight = FontWeight.Bold) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                LanguageCard("🇷🇺", "الروسية", "ru", language == "ru", Modifier.weight(1f)) { onLanguage("ru") }
                LanguageCard("🇬🇧", "الإنجليزية", "en", language == "en", Modifier.weight(1f)) { onLanguage("en") }
            }
        }
        item { Text("مسارك التعليمي", color = Navy, fontSize = 19.sp, fontWeight = FontWeight.Bold) }
        item {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(18.dp)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(if (language == "ru") "الدرس الأول: الأبجدية الروسية" else "Lesson 1: English alphabet", fontWeight = FontWeight.Bold, color = Navy)
                    Text("المستوى A0 • مبتدئ تماماً", color = Royal)
                    LinearProgressIndicator(progress = { 0f }, modifier = Modifier.fillMaxWidth())
                    Text("ابدأ بالحروف والأصوات ثم انتقل إلى الكلمات والمحادثة.", fontSize = 12.sp, color = Navy.copy(alpha = .7f))
                }
            }
        }
        item {
            Text("Developed by NABD ACADEMY FOR MEDICAL SCIENCE", color = Navy.copy(alpha = .55f), fontSize = 10.sp)
        }
    }
}

@Composable
private fun LanguageCard(flag: String, title: String, code: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = modifier, colors = CardDefaults.cardColors(containerColor = if (selected) Color(0xFFE5EEFC) else Color.White), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(flag, fontSize = 30.sp)
            Text(title, fontWeight = FontWeight.Bold, color = Navy)
            Text(if (selected) "محددة" else "اختيار", color = Royal, fontSize = 11.sp)
        }
    }
}

@Composable
private fun LessonsScreen(language: String) {
    val lessons = if (language == "ru") listOf(
        "01  الأبجدية الروسية — Кириллица",
        "02  أصوات الحروف والنطق",
        "03  التحيات والتعارف",
        "04  الضمائر والجمل الأولى",
        "05  الأرقام والأيام",
        "06  الأسماء والجنس النحوي",
        "07  الأفعال في المضارع",
        "08  محادثات الحياة اليومية"
    ) else listOf(
        "01  English alphabet",
        "02  Letter sounds and pronunciation",
        "03  Greetings and introductions",
        "04  Pronouns and first sentences",
        "05  Numbers and days",
        "06  Nouns and articles",
        "07  Present tense verbs",
        "08  Everyday conversations"
    )
    Column(Modifier.fillMaxSize().padding(18.dp)) {
        Text("المسار التعليمي", fontSize = 24.sp, color = Navy, fontWeight = FontWeight.Bold)
        Text(if (language == "ru") "اللغة الروسية • مستوى مبتدئ" else "English • Beginner level", color = Royal)
        Spacer(Modifier.height(14.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            items(lessons) { lesson ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(15.dp)) {
                    Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.PlayCircle, null, tint = Royal)
                        Spacer(Modifier.width(12.dp))
                        Text(lesson, color = Navy, fontWeight = FontWeight.Medium)
                    }
                }
            }
        }
    }
}

@Composable
private fun TutorScreen(language: String) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var input by remember { mutableStateOf("") }
    var heard by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("يمكنك استخدام ميكروفون الهاتف للتدرب على النطق.") }
    var tts by remember { mutableStateOf<TextToSpeech?>(null) }
    var speechRecognizer by remember { mutableStateOf<SpeechRecognizer?>(null) }
    val speechLocale = if (language == "ru") Locale("ru", "RU") else Locale.US

    DisposableEffect(Unit) {
        tts = TextToSpeech(context) { }
        onDispose {
            tts?.shutdown()
            speechRecognizer?.destroy()
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            status = "تم السماح بالميكروفون. اضغط على الميكروفون لبدء التدريب."
        } else status = "يلزم السماح باستخدام الميكروفون للتعرف على الكلام."
    }

    fun speak(text: String) {
        val engine = tts
        if (engine == null) { status = "محرك النطق غير جاهز بعد."; return }
        val result = engine.setLanguage(speechLocale)
        if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
            status = "حزمة الصوت لهذه اللغة غير متوفرة على جهازك. ثبّت صوت اللغة من إعدادات تحويل النص إلى كلام."
        } else {
            engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "mohammed-ai-tts")
            status = "يتم نطق العبارة باستخدام محرك الصوت في جهازك."
        }
    }

    fun listen() {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            status = "التعرف على الكلام غير متاح على هذا الجهاز."
            return
        }
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            permissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            return
        }
        speechRecognizer?.destroy()
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).also { recognizer ->
            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) { status = "استمع الآن... تحدث بوضوح." }
                override fun onBeginningOfSpeech() { status = "أستمع إليك..." }
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() { status = "جارٍ معالجة الكلام..." }
                override fun onError(error: Int) { status = "لم أتمكن من فهم الصوت. حاول مجدداً." }
                override fun onResults(results: Bundle?) {
                    heard = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                    status = if (heard.isNotBlank()) "تم تحويل كلامك إلى نص. راجع النتيجة وتدرّب مرة أخرى." else "لم يتم التقاط كلمات واضحة."
                }
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, speechLocale.toLanguageTag())
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            }
            recognizer.startListening(intent)
        }
    }

    Column(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("المدرّس الصوتي", fontSize = 24.sp, color = Navy, fontWeight = FontWeight.Bold)
        Text(if (language == "ru") "تدرّب على الروسية مع شرح عربي" else "Practice English with Arabic support", color = Royal)
        Card(colors = CardDefaults.cardColors(containerColor = Navy), shape = RoundedCornerShape(22.dp)) {
            Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("AI LANGUAGE COACH", color = Gold, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                Text(if (language == "ru") "Привет! Как тебя зовут?" else "Hello! What is your name?", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text(if (language == "ru") "مرحباً! ما اسمك؟" else "مرحباً! ما اسمك؟", color = Color.White.copy(alpha = .8f))
                Button(onClick = { speak(if (language == "ru") "Привет! Как тебя зовут?" else "Hello! What is your name?") }) {
                    Icon(Icons.Default.VolumeUp, null); Spacer(Modifier.width(8.dp)); Text("استمع إلى النطق")
                }
            }
        }
        Button(onClick = { listen() }, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Default.Mic, null); Spacer(Modifier.width(8.dp)); Text("تحدث الآن")
        }
        Text(status, color = Navy.copy(alpha = .7f), fontSize = 12.sp)
        if (heard.isNotBlank()) {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
                Column(Modifier.padding(14.dp)) {
                    Text("ما التقطه الهاتف", color = Royal, fontWeight = FontWeight.Bold)
                    Text(heard, color = Navy)
                }
            }
        }
        OutlinedTextField(
            value = input, onValueChange = { input = it }, modifier = Modifier.fillMaxWidth(),
            label = { Text("اكتب إجابتك للتدريب") },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done)
        )
        Text("تنبيه: هذه النسخة تستخدم محرك النطق والتعرف على الكلام المتاح في جهازك. المحادثة التوليدية الحية مع نموذج ذكاء اصطناعي صوتي تحتاج إلى خادم آمن ومفتاح خدمة، ولم يتم ربطها بعد.", color = Navy.copy(alpha = .65f), fontSize = 11.sp)
    }
}

@Composable
private fun DictionaryScreen() {
    val entries = listOf(
        Triple("Привет", "مرحباً", "Hello"),
        Triple("Спасибо", "شكراً", "Thank you"),
        Triple("Пожалуйста", "من فضلك / عفواً", "Please / You're welcome"),
        Triple("До свидания", "إلى اللقاء", "Goodbye"),
        Triple("Дом", "منزل", "House"),
        Triple("Книга", "كتاب", "Book"),
        Triple("Вода", "ماء", "Water"),
        Triple("Друг", "صديق", "Friend")
    )
    var query by remember { mutableStateOf("") }
    val filtered = entries.filter { (ru, ar, en) -> "$ru $ar $en".contains(query, ignoreCase = true) }
    Column(Modifier.fillMaxSize().padding(18.dp)) {
        Text("القاموس الثلاثي", fontSize = 24.sp, color = Navy, fontWeight = FontWeight.Bold)
        Text("العربية • Русский • English", color = Royal)
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(query, { query = it }, modifier = Modifier.fillMaxWidth(), label = { Text("ابحث عن كلمة") }, leadingIcon = { Icon(Icons.Default.Search, null) })
        Spacer(Modifier.height(10.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(filtered) { (ru, ar, en) ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(14.dp)) {
                    Column(Modifier.fillMaxWidth().padding(14.dp)) {
                        Text(ru, color = Royal, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        Text("العربية: $ar", color = Navy)
                        Text("English: $en", color = Navy.copy(alpha = .7f), fontSize = 13.sp)
                    }
                }
            }
        }
        Text("قاموس تأسيسي محدود في هذه المرحلة، وليس معجماً شاملاً بعد.", color = Navy.copy(alpha = .55f), fontSize = 10.sp)
    }
}

@Composable
private fun ProfileScreen() {
    Column(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("ملفي التعليمي", fontSize = 24.sp, color = Navy, fontWeight = FontWeight.Bold)
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(20.dp)) {
            Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("محمد خالد العرجا", color = Navy, fontWeight = FontWeight.Bold, fontSize = 19.sp)
                Text("المستوى التأسيسي • A0", color = Royal)
                Text("الدروس المكتملة: 0")
                LinearProgressIndicator(progress = { 0f }, modifier = Modifier.fillMaxWidth())
                Text("سيتم تفعيل حفظ التقدم والحسابات والمزامنة السحابية في مرحلة ربط الخادم.", color = Navy.copy(alpha = .65f), fontSize = 12.sp)
            }
        }
        Text("Developed by NABD ACADEMY FOR MEDICAL SCIENCE", color = Navy.copy(alpha = .55f), fontSize = 10.sp)
    }
}
