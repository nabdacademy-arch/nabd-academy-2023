/* NABD World Languages — original introductory practice, not accredited coursework.
   Modern standard or explicitly identified variety; translations are communicative. */
(function(g){
const prompts=[
 ["greet","مرحبًا.","Hello."],["thanks","شكرًا.","Thank you."],["please","من فضلك.","Please."],["goodbye","إلى اللقاء.","Goodbye."],
 ["name","اسمي سام.","My name is Sam."],["how","كيف حالك؟","How are you?"],["yes","نعم.","Yes."],["no","لا.","No."],
 ["where","أين المحطة؟","Where is the station?"],["cost","كم السعر؟","How much is it?"],["help","أحتاج إلى المساعدة.","I need help."],["water","أريد ماءً.","I would like water."],
 ["repeat","هل يمكنك أن تعيد ذلك؟","Could you repeat that?"],["understand","لا أفهم.","I do not understand."],["study","أنا أدرس اللغة.","I am studying the language."],["question","لدي سؤال.","I have a question."]
];
const units=[["first","الكلمات الأولى","First words"],["meet","التعارف","Meeting people"],["travel","السفر والحياة","Travel & daily life"],["learn","في الفصل","In the classroom"]];
const deep=[
 ["en","English","الإنجليزية","en-US"],["fr","Français","الفرنسية","fr-FR"],["es","Español","الإسبانية","es-ES"],["de","Deutsch","الألمانية","de-DE"],["tr","Türkçe","التركية","tr-TR"],["ru","Русский","الروسية","ru-RU"],["it","Italiano","الإيطالية","it-IT"],["pt","Português (Brasil)","البرتغالية البرازيلية","pt-BR"]
];
const raw=[
 ["ar","العربية الفصحى","العربية الفصحى","Modern Standard Arabic","ar","مرحبًا.|شكرًا.|من فضلك.|إلى اللقاء.|اسمي سام.|كيف حالك؟|نعم.|لا.|أين المحطة؟|كم السعر؟|أحتاج إلى المساعدة.|أريد ماءً.|هل يمكنك أن تعيد ذلك؟|لا أفهم.|أنا أدرس اللغة.|لدي سؤال."],
 ["zh","普通话","الصينية (الماندرين)","Mandarin Chinese","zh-CN","你好。|谢谢。|请。|再见。|我叫萨姆。|你好吗？|是的。|不。|车站在哪里？|多少钱？|我需要帮助。|我想要水。|请再说一遍好吗？|我不明白。|我在学习这门语言。|我有一个问题。","Nǐ hǎo.|Xièxie.|Qǐng.|Zàijiàn.|Wǒ jiào Sàmǔ.|Nǐ hǎo ma?|Shì de.|Bù.|Chēzhàn zài nǎlǐ?|Duōshao qián?|Wǒ xūyào bāngzhù.|Wǒ xiǎng yào shuǐ.|Qǐng zài shuō yí biàn hǎo ma?|Wǒ bù míngbai.|Wǒ zài xuéxí zhè mén yǔyán.|Wǒ yǒu yí ge wèntí."],
 ["ja","日本語","اليابانية","Japanese","ja-JP","こんにちは。|ありがとうございます。|お願いします。|さようなら。|サムです。|お元気ですか？|はい。|いいえ。|駅はどこですか？|いくらですか？|助けが必要です。|水をください。|もう一度言っていただけますか？|わかりません。|この言語を勉強しています。|質問があります。","Konnichiwa.|Arigatō gozaimasu.|Onegaishimasu.|Sayōnara.|Samu desu.|Ogenki desu ka?|Hai.|Iie.|Eki wa doko desu ka?|Ikura desu ka?|Tasuke ga hitsuyō desu.|Mizu o kudasai.|Mō ichido itte itadakemasu ka?|Wakarimasen.|Kono gengo o benkyō shite imasu.|Shitsumon ga arimasu."],
 ["ko","한국어","الكورية","Korean","ko-KR","안녕하세요.|감사합니다.|부탁드립니다.|안녕히 가세요.|제 이름은 샘입니다.|잘 지내세요?|네.|아니요.|역이 어디에 있어요?|얼마예요?|도움이 필요해요.|물 주세요.|다시 말해 주시겠어요?|이해하지 못하겠어요.|이 언어를 공부하고 있어요.|질문이 있어요.","Annyeonghaseyo.|Gamsahamnida.|Butakdeurimnida.|Annyeonghi gaseyo.|Je ireumeun Saemimnida.|Jal jinaeseyo?|Ne.|Aniyo.|Yeogi eodie isseoyo?|Eolmayeyo?|Doumi piryohaeyo.|Mul juseyo.|Dasi malhae jusigesseoyo?|Ihaehaji mothagesseoyo.|I eoneoreul gongbuhago isseoyo.|Jilmuni isseoyo."],
 ["hi","हिन्दी","الهندية","Hindi","hi-IN","नमस्ते।|धन्यवाद।|कृपया।|फिर मिलेंगे।|मेरा नाम सैम है।|आप कैसे हैं?|हाँ।|नहीं।|स्टेशन कहाँ है?|यह कितने का है?|मुझे मदद चाहिए।|मुझे पानी चाहिए।|क्या आप दोबारा कह सकते हैं?|मुझे समझ नहीं आया।|मैं यह भाषा सीख रहा हूँ।|मेरा एक सवाल है।","Namaste.|Dhanyavād.|Kripayā.|Phir milenge.|Merā nām Saim hai.|Āp kaise hain?|Hā̃.|Nahī̃.|Station kahā̃ hai?|Yah kitne kā hai?|Mujhe madad chāhiye.|Mujhe pānī chāhiye.|Kyā āp dobārā kah sakte hain?|Mujhe samajh nahī̃ āyā.|Main yah bhāshā sīkh rahā hū̃.|Merā ek savāl hai."],
 ["ur","اردو","الأردية","Urdu","ur-PK","السلام علیکم۔|شکریہ۔|براہِ کرم۔|خدا حافظ۔|میرا نام سیم ہے۔|آپ کیسے ہیں؟|جی ہاں۔|نہیں۔|اسٹیشن کہاں ہے؟|یہ کتنے کا ہے؟|مجھے مدد چاہیے۔|مجھے پانی چاہیے۔|کیا آپ دوبارہ کہہ سکتے ہیں؟|مجھے سمجھ نہیں آئی۔|میں یہ زبان سیکھ رہا ہوں۔|میرا ایک سوال ہے۔","Assalāmu alaikum.|Shukriyā.|Barāh-e karam.|Khudā hāfiz.|Merā nām Sam hai.|Āp kaise hain?|Jī hā̃.|Nahī̃.|Station kahā̃ hai?|Yeh kitne kā hai?|Mujhe madad chāhiye.|Mujhe pānī chāhiye.|Kyā āp dobārā keh sakte hain?|Mujhe samajh nahī̃ āī.|Main yeh zabān sīkh rahā hū̃.|Merā ek savāl hai."],
 ["fa","فارسی","الفارسية","Persian","fa-IR","سلام.|ممنون.|لطفاً.|خداحافظ.|اسم من سام است.|حال شما چطور است؟|بله.|نه.|ایستگاه کجاست؟|قیمتش چقدر است؟|به کمک نیاز دارم.|آب می‌خواهم.|می‌توانید دوباره بگویید؟|نمی‌فهمم.|دارم این زبان را یاد می‌گیرم.|یک سؤال دارم.","Salām.|Mamnun.|Lotfan.|Khodāhāfez.|Esm-e man Sām ast.|Hāl-e shomā chetor ast?|Bale.|Na.|Istgāh kojāst?|Qeymatash cheqadr ast?|Be komak niyāz dāram.|Āb mikhāham.|Mitavānid dobāre beguyid?|Nemifahmam.|Dāram in zabān rā yād migiram.|Yek so'āl dāram."],
 ["id","Bahasa Indonesia","الإندونيسية","Indonesian","id-ID","Halo.|Terima kasih.|Tolong.|Sampai jumpa.|Nama saya Sam.|Apa kabar?|Ya.|Tidak.|Di mana stasiun?|Berapa harganya?|Saya perlu bantuan.|Saya ingin air.|Bisa diulangi?|Saya tidak mengerti.|Saya sedang belajar bahasa ini.|Saya punya pertanyaan."],
 ["sw","Kiswahili","السواحيلية","Swahili","sw-KE","Habari.|Asante.|Tafadhali.|Kwaheri.|Jina langu ni Sam.|Habari yako?|Ndiyo.|Hapana.|Stesheni iko wapi?|Bei gani?|Ninahitaji msaada.|Ningependa maji.|Unaweza kurudia?|Sielewi.|Ninajifunza lugha hii.|Nina swali."],
 ["bn","বাংলা","البنغالية","Bengali","bn-BD","নমস্কার।|ধন্যবাদ।|দয়া করে।|বিদায়।|আমার নাম স্যাম।|আপনি কেমন আছেন?|হ্যাঁ।|না।|স্টেশন কোথায়?|দাম কত?|আমার সাহায্য দরকার।|আমি পানি চাই।|আপনি আবার বলতে পারেন?|আমি বুঝতে পারছি না।|আমি এই ভাষা শিখছি।|আমার একটি প্রশ্ন আছে।"],
 ["uk","Українська","الأوكرانية","Ukrainian","uk-UA","Добрий день!|Дякую.|Будь ласка.|До побачення.|Мене звати Сем.|Як у вас справи?|Так.|Ні.|Де станція?|Скільки це коштує?|Мені потрібна допомога.|Я хочу води.|Можете повторити?|Я не розумію.|Я вивчаю цю мову.|У мене є запитання."],
 ["nl","Nederlands","الهولندية","Dutch","nl-NL","Hallo.|Dank u wel.|Alstublieft.|Tot ziens.|Ik heet Sam.|Hoe gaat het met u?|Ja.|Nee.|Waar is het station?|Hoeveel kost het?|Ik heb hulp nodig.|Ik wil graag water.|Kunt u dat herhalen?|Ik begrijp het niet.|Ik leer deze taal.|Ik heb een vraag."],
 ["el","Ελληνικά","اليونانية","Greek","el-GR","Γεια σας.|Ευχαριστώ.|Παρακαλώ.|Αντίο.|Με λένε Σαμ.|Τι κάνετε;|Ναι.|Όχι.|Πού είναι ο σταθμός;|Πόσο κοστίζει;|Χρειάζομαι βοήθεια.|Θα ήθελα νερό.|Μπορείτε να το επαναλάβετε;|Δεν καταλαβαίνω.|Μαθαίνω αυτή τη γλώσσα.|Έχω μια ερώτηση.","Ya sas.|Efcharistó.|Parakaló.|Adío.|Me léne Sam.|Ti kánete?|Ne.|Óchi.|Poú íne o stathmós?|Póso kostízi?|Chriázome voíthia.|Tha íthela neró.|Boríte na to epanalávete?|Den katalavéno.|Mathéno aftí ti glóssa.|Écho mia erótisi."],
 ["vi","Tiếng Việt","الفيتنامية","Vietnamese","vi-VN","Xin chào.|Cảm ơn.|Làm ơn.|Tạm biệt.|Tôi tên là Sam.|Bạn khỏe không?|Vâng.|Không.|Nhà ga ở đâu?|Bao nhiêu tiền?|Tôi cần giúp đỡ.|Tôi muốn uống nước.|Bạn có thể nói lại được không?|Tôi không hiểu.|Tôi đang học ngôn ngữ này.|Tôi có một câu hỏi."],
 ["pl","Polski","البولندية","Polish","pl-PL","Dzień dobry.|Dziękuję.|Proszę.|Do widzenia.|Mam na imię Sam.|Jak się pan ma?|Tak.|Nie.|Gdzie jest stacja?|Ile to kosztuje?|Potrzebuję pomocy.|Poproszę wodę.|Czy może pan to powtórzyć?|Nie rozumiem.|Uczę się tego języka.|Mam pytanie."],
 ["he","עברית","العبرية","Hebrew","he-IL","שלום.|תודה.|בבקשה.|להתראות.|קוראים לי סם.|מה שלומך?|כן.|לא.|איפה התחנה?|כמה זה עולה?|אני צריך עזרה.|אני רוצה מים.|אפשר לחזור על זה?|אני לא מבין.|אני לומד את השפה הזאת.|יש לי שאלה.","Shalom.|Toda.|Bevakasha.|Lehitraot.|Kor'im li Sam.|Ma shlomkha?|Ken.|Lo.|Eifo hatachana?|Kama ze ole?|Ani tsarikh ezra.|Ani rotse mayim.|Efshar lakhzor al ze?|Ani lo mevin.|Ani lomed et hasafa hazot.|Yesh li she'ela."]
];
const notes={
 ar:["الفصحى الحديثة؛ المثال يخاطب مذكرًا حيث يلزم.","Modern Standard Arabic; masculine addressee where marked."],
 hi:["صيغة المتحدث المذكر في جملة التعلّم، وخطاب مهذب بصيغة المذكر.","Masculine speaker in the studying phrase; polite masculine address."],
 ur:["صيغة المتحدث المذكر في جملة التعلّم؛ خطاب مهذب.","Masculine speaker in studying; polite address."],
 he:["صيغ المتحدث المذكر في بعض الجمل.","Masculine speaker forms in some phrases."],
 pl:["صيغة مهذبة لمخاطبة رجل (pan).","Polite masculine addressee (pan)."],
 ko:["صيغة مهذبة؛ تحية الوداع هنا لمن يغادر.","Polite register; this goodbye is said to someone leaving."],
 ja:["صيغة مهذبة؛ さようなら ليس التحية اليومية الوحيدة للوداع.","Polite register; sayōnara is not the only everyday farewell."],
 zh:["الماندرين بالحروف المبسّطة، مع بينيين. الرد بنعم أو لا يعتمد على السؤال.","Simplified Mandarin with pinyin. Yes/no replies depend on the question."],
 sw:["السواحيلية العامة، أمثلة مفردة للمحادثة اليومية.","General Swahili; singular everyday conversation."],
 bn:["بنغالية عامة؛ استُخدم পানি للماء.","General Bengali; pāni is used for water."]
};
const courses=raw.map(([code,native,ar,en,locale,phrases,roman])=>({code,native,ar,en,locale,notes:notes[code]||["عبارات تمهيدية للمحادثة اليومية.","Introductory phrases for everyday conversation."],phrases:phrases.split("|").map((text,i)=>({key:prompts[i][0],ar:prompts[i][1],en:prompts[i][2],text,roman:roman?.split("|")[i]||""}))}));
const data={prompts,units,deep,courses};
if(typeof module==="object"&&module.exports)module.exports=data;else g.NABDWorldCurriculum=data;
})(globalThis);
