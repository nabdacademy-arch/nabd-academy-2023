/* Original beginner practice material, aligned by communicative meaning, not word for word. */
(function(root){
"use strict";
const locales=[
 ["en","English","الإنجليزية","en-US"],["fr","Français","الفرنسية","fr-FR"],
 ["es","Español","الإسبانية","es-ES"],["de","Deutsch","الألمانية","de-DE"],
 ["tr","Türkçe","التركية","tr-TR"],["ru","Русский","الروسية","ru-RU"]
];
const lessons=[
["introductions","التعارف","Introductions","تلتقي بزميل جديد. حيّه وقدّم نفسك واسأله من أين أتى.","You meet someone new. Greet them, introduce yourself and ask where they are from.",[
["مرحبًا، كيف حالك؟","Hello, how are you?","Bonjour, comment allez-vous ?","Hola, ¿cómo está?","Hallo, wie geht es Ihnen?","Merhaba, nasılsınız?","Здравствуйте, как у вас дела?"],
["اسمي سام.","My name is Sam.","Je m’appelle Sam.","Me llamo Sam.","Ich heiße Sam.","Benim adım Sam.","Меня зовут Сэм."],
["سعيد بلقائك.","Nice to meet you.","Ravi de vous rencontrer.","Mucho gusto.","Schön, Sie kennenzulernen.","Tanıştığımıza memnun oldum.","Приятно познакомиться."],
["من أين أنت؟","Where are you from?","D’où venez-vous ?","¿De dónde es?","Woher kommen Sie?","Nerelisiniz?","Откуда вы?"]
]],
["transport","المواصلات والاتجاهات","Transport & directions","أنت في مدينة جديدة وتريد الوصول إلى محطة القطار.","You are in a new city and want to get to the train station.",[
["أين محطة القطار؟","Where is the train station?","Où est la gare ?","¿Dónde está la estación de tren?","Wo ist der Bahnhof?","Tren istasyonu nerede?","Где железнодорожный вокзал?"],
["هل يمكنني الذهاب مشيًا؟","Can I walk there?","Est-ce que je peux y aller à pied ?","¿Puedo ir a pie?","Kann ich zu Fuß dorthin gehen?","Oraya yürüyerek gidebilir miyim?","Туда можно дойти пешком?"],
["تذكرة واحدة، من فضلك.","One ticket, please.","Un billet, s’il vous plaît.","Un billete, por favor.","Eine Fahrkarte, bitte.","Bir bilet, lütfen.","Один билет, пожалуйста."],
["متى ينطلق القطار؟","When does the train leave?","Quand part le train ?","¿Cuándo sale el tren?","Wann fährt der Zug ab?","Tren ne zaman kalkıyor?","Когда отправляется поезд?"]
]],
["cafe","في المقهى","At a café","اطلب شيئًا تشربه واسأل عن السعر أو الحساب.","Order something to drink and ask about the price or the bill.",[
["هل يمكنني رؤية القائمة؟","Can I see the menu?","Est-ce que je peux voir le menu ?","¿Puedo ver el menú?","Kann ich die Speisekarte sehen?","Menüyü görebilir miyim?","Можно посмотреть меню?"],
["أريد شايًا، من فضلك.","I’d like some tea, please.","Je voudrais du thé, s’il vous plaît.","Quisiera un té, por favor.","Ich hätte gern einen Tee, bitte.","Bir çay istiyorum, lütfen.","Мне чай, пожалуйста."],
["كم السعر؟","How much is it?","Combien ça coûte ?","¿Cuánto cuesta?","Wie viel kostet das?","Bu ne kadar?","Сколько это стоит?"],
["الحساب، من فضلك.","The bill, please.","L’addition, s’il vous plaît.","La cuenta, por favor.","Die Rechnung, bitte.","Hesap, lütfen.","Счёт, пожалуйста."]
]],
["shopping","التسوّق","Shopping","أنت في متجر ملابس. اسأل عن المقاس وطريقة الدفع.","You are in a clothing shop. Ask about size and payment.",[
["هل لديكم مقاس أكبر؟","Do you have a larger size?","Vous avez une taille au-dessus ?","¿Tiene una talla más grande?","Haben Sie eine größere Größe?","Daha büyük bir beden var mı?","У вас есть размер побольше?"],
["هل يمكنني تجربته؟","Can I try it on?","Est-ce que je peux l’essayer ?","¿Puedo probármelo?","Kann ich das anprobieren?","Bunu deneyebilir miyim?","Можно это примерить?"],
["هل يمكنني الدفع بالبطاقة؟","Can I pay by card?","Est-ce que je peux payer par carte ?","¿Puedo pagar con tarjeta?","Kann ich mit Karte bezahlen?","Kartla ödeyebilir miyim?","Можно заплатить картой?"],
["سآخذه، شكرًا.","I’ll take it, thank you.","Je vais le prendre, merci.","Me lo llevo, gracias.","Ich nehme es, danke.","Bunu alıyorum, teşekkür ederim.","Я это возьму, спасибо."]
]],
["study","الدراسة والجامعة","Study & university","عندك أول درس في مكان جديد. اعثر على القاعة واطلب توضيحًا.","It is your first class in a new place. Find the room and ask for clarification.",[
["أين المكتبة؟","Where is the library?","Où est la bibliothèque ?","¿Dónde está la biblioteca?","Wo ist die Bibliothek?","Kütüphane nerede?","Где библиотека?"],
["متى يبدأ الدرس؟","When does the class start?","Quand commence le cours ?","¿Cuándo empieza la clase?","Wann beginnt der Unterricht?","Ders ne zaman başlıyor?","Когда начинается занятие?"],
["هل يمكنك أن تعيد ما قلت؟","Could you say that again?","Vous pouvez répéter ?","¿Puede repetirlo?","Können Sie das wiederholen?","Tekrar edebilir misiniz?","Вы можете повторить?"],
["لدي سؤال.","I have a question.","J’ai une question.","Tengo una pregunta.","Ich habe eine Frage.","Bir sorum var.","У меня есть вопрос."]
]],
["plans","المواعيد والخطط","Plans & invitations","اتفق مع صديق على وقت للقاء، وتعلّم كيف تقترح وقتًا بديلًا.","Arrange to meet a friend and suggest another time.",[
["هل أنت متفرغ غدًا؟","Are you free tomorrow?","Tu es libre demain ?","¿Estás libre mañana?","Hast du morgen Zeit?","Yarın boş musun?","Ты завтра свободен?"],
["لنلتقِ في الساعة الثالثة.","Let’s meet at three.","On se retrouve à trois heures.","Quedemos a las tres.","Treffen wir uns um drei.","Saat üçte buluşalım.","Давай встретимся в три часа."],
["هل يناسبك يوم الجمعة بدلًا من ذلك؟","Does Friday work instead?","Est-ce que vendredi t’arrange mieux ?","¿Y el viernes te viene bien?","Passt dir stattdessen Freitag?","Onun yerine cuma sana uyar mı?","А в пятницу тебе удобно?"],
["أراك غدًا!","See you tomorrow!","À demain !","¡Hasta mañana!","Bis morgen!","Yarın görüşürüz!","До завтра!"]
]]
];
const api={locales,lessons};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDLinguaGeneral=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
