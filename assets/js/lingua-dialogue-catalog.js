/* Conversation variations: 200 everyday actions × 5 conversational goals.
   Keep the three authored conversations in their corresponding topic slots. */
(function(root){
"use strict";
const cjs=typeof module==="object"&&module.exports;
const curriculum=cjs?require("./lingua-curriculum.js"):root.NABDLinguaCurriculum;
const authored=cjs?require("./lingua-dialogue-data.js"):root.NABDLinguaDialogues;
if(!curriculum||!authored)return;
const {locales,lessons,chapters,exampleRows}=curriculum;
const original={coffee:"cafe",transit:"station",campus:"library"};
// Localized setting cues in the same order as the six language selectors.
const settings={
 intro:["Nice to meet you!","Ravi de faire votre connaissance !","¡Encantado de conocerle!","Schön, Sie kennenzulernen!","Tanıştığımıza memnun oldum!","Приятно познакомиться!","Che piacere conoscersi!", "Que bom conhecer você!"],
 social:["I’m glad we have a moment to talk.","Ça me fait plaisir qu’on ait un moment pour parler.","Me alegra que tengamos un momento para hablar.","Schön, dass wir kurz reden können.","Konuşmaya vaktimiz olmasına sevindim.","Хорошо, что у нас есть время поговорить.","Che bello poter parlare un po’!", "Que bom que temos um tempo para conversar!"],
 home:["Let’s talk about things at home.","Parlons de ce qu’il y a à faire à la maison.","Hablemos de las cosas de casa.","Sprechen wir darüber, was zu Hause ansteht.","Evde yapılacakları konuşalım.","Давайте поговорим о домашних делах.","Parliamo di quello che c’è da fare a casa.", "Vamos falar do que precisamos fazer em casa."],
 appointments:["Let’s look at the schedule.","Regardons le planning.","Veamos la agenda.","Schauen wir in den Kalender.","Takvime bakalım.","Давайте посмотрим расписание.","Controlliamo l’agenda.", "Vamos conferir a agenda."],
 city:["I know this area well.","Je connais bien le quartier.","Conozco bien esta zona.","Ich kenne mich hier gut aus.","Bu çevreyi iyi bilirim.","Я хорошо знаю этот район.","Conosco bene la zona.", "Conheço bem a região."],
 transit:["Welcome to the transport information desk.","Vous êtes au guichet d’information.","Está en el punto de información de transporte.","Willkommen an der Fahrplanauskunft.","Ulaşım danışma noktasına hoş geldiniz.","Вы у справочной стойки.","Benvenuti all’ufficio informazioni sui trasporti.", "Boas-vindas ao balcão de informações de transporte."],
 travel:["Hello, you’re at the airport information desk.","Bonjour, vous êtes au point d’information de l’aéroport.","Hola, este es el mostrador de información del aeropuerto.","Guten Tag, Sie sind bei der Flughafenauskunft.","Merhaba, burası havalimanı danışma masası.","Здравствуйте, это справочная аэропорта.","Salve, questo è il punto informazioni dell’aeroporto.", "Olá, aqui é o balcão de informações do aeroporto."],
 stay:["Welcome to the hotel.","Bienvenue à l’hôtel.","Le damos la bienvenida al hotel.","Willkommen im Hotel.","Otelimize hoş geldiniz.","Добро пожаловать в наш отель.","Benvenuti in albergo.", "Boas-vindas ao hotel."],
 coffee:["Welcome to our café.","Bienvenue dans notre café.","Le damos la bienvenida a nuestra cafetería.","Willkommen in unserem Café.","Kafemize hoş geldiniz.","Добро пожаловать в наше кафе.","Benvenuti al nostro caffè.", "Boas-vindas à nossa cafeteria."],
 dining:["Good evening! Welcome to our restaurant.","Bonsoir ! Bienvenue dans notre restaurant.","¡Buenas noches! Le damos la bienvenida a nuestro restaurante.","Guten Abend! Willkommen in unserem Restaurant.","İyi akşamlar! Restoranımıza hoş geldiniz.","Добрый вечер! Добро пожаловать в наш ресторан.","Buonasera, benvenuti al ristorante.", "Boa noite, boas-vindas ao restaurante."],
 groceries:["Good morning! Everything is out on the shelves.","Bonjour ! Tout est en rayon.","¡Buenos días! Todo está en los estantes.","Guten Morgen! Alles steht in den Regalen.","Günaydın! Her şey raflarda.","Доброе утро! Всё выставлено на полках.","Buongiorno! I prodotti sono sugli scaffali.", "Bom dia! Os produtos estão nas prateleiras."],
 clothes:["Hello! Feel free to look around.","Bonjour ! Regardez tranquillement.","¡Hola! Puede mirar con calma.","Hallo! Schauen Sie sich gerne um.","Merhaba! Rahatça göz atabilirsiniz.","Здравствуйте! Можете спокойно осмотреться.","Salve, dia pure un’occhiata.", "Olá, fique à vontade para olhar."],
 pay:["Hello! You’re at the checkout.","Bonjour ! Vous êtes à la caisse.","¡Hola! Está en la caja.","Hallo! Sie sind an der Kasse.","Merhaba! Kasadasınız.","Здравствуйте! Вы у кассы.","Salve, questa è la cassa.", "Olá, este é o caixa."],
 campus:["Welcome to the student help desk.","Bienvenue à l’accueil des étudiants.","Le damos la bienvenida al punto de atención al estudiante.","Willkommen beim Studierendenservice.","Öğrenci danışma masasına hoş geldiniz.","Добро пожаловать в студенческую справочную.","Salve, questo è lo sportello studenti.", "Olá, aqui é a central de atendimento ao estudante."],
 class:["We have a little time before class starts.","Il nous reste un peu de temps avant le cours.","Tenemos un poco de tiempo antes de empezar la clase.","Wir haben noch etwas Zeit, bevor der Unterricht beginnt.","Ders başlamadan önce biraz vaktimiz var.","До начала занятия у нас есть немного времени.","Manca ancora un po’ all’inizio della lezione.", "Ainda falta um pouco para a aula começar."],
 work:["Let’s take a minute to go over your tasks.","Prenons un instant pour parler de vos tâches.","Dediquemos un momento a repasar sus tareas.","Gehen wir kurz Ihre Aufgaben durch.","Görevlerinizi kısaca gözden geçirelim.","Давайте коротко обсудим ваши задачи.","Rivediamo un attimo i suoi compiti.", "Vamos repassar suas tarefas rapidinho."],
 phone:["Hello, this is technical support.","Bonjour, vous êtes au service d’assistance technique.","Hola, le atiende el servicio de soporte técnico.","Guten Tag, hier ist der technische Support.","Merhaba, teknik destek hattına ulaştınız.","Здравствуйте, это техническая поддержка.","Salve, assistenza tecnica.", "Olá, aqui é o suporte técnico."],
 leisure:["We have some free time this weekend.","On a un peu de temps libre ce week-end.","Tenemos algo de tiempo libre este fin de semana.","Dieses Wochenende haben wir etwas Freizeit.","Bu hafta sonu biraz boş vaktimiz var.","В эти выходные у нас есть свободное время.","Abbiamo del tempo libero questo fine settimana.", "Temos um tempo livre neste fim de semana."],
 outdoors:["Let’s make a plan for being outdoors.","Préparons une activité en plein air.","Hagamos un plan para salir al aire libre.","Planen wir etwas für draußen.","Açık havada ne yapacağımızı planlayalım.","Давайте спланируем, чем заняться на свежем воздухе.","Organizziamo qualcosa all’aria aperta.", "Vamos planejar uma atividade ao ar livre."],
 services:["Hello, this is the service desk.","Bonjour, vous êtes au comptoir d’accueil.","Hola, le atiende el mostrador de servicios.","Guten Tag, Sie sind an der Servicetheke.","Merhaba, burası danışma masası.","Здравствуйте, вы у стойки обслуживания.","Salve, questo è lo sportello assistenza.", "Olá, aqui é o balcão de atendimento."]
};
const frames={
 intent:{rows:[0,3],cues:[["عبّر عمّا تود فعله","Say what you’d like to do"],["أكّد ما تفضّل فعله","Confirm what you prefer to do"]],lines:[
 ["What would you like to do?","And what would you prefer?","Thanks, that helps me understand."],
 ["Que souhaitez-vous faire ?","Et que préférez-vous faire ?","Merci, je comprends mieux."],
 ["¿Qué le gustaría hacer?","¿Y qué prefiere hacer?","Gracias, ahora entiendo mejor."],
 ["Was würden Sie gerne tun?","Und was würden Sie bevorzugen?","Danke, jetzt verstehe ich es besser."],
 ["Ne yapmak istersiniz?","Peki, tercihiniz nedir?","Teşekkürler, şimdi daha iyi anladım."],
 ["Что бы вы хотели сделать?","А что вы предпочитаете?","Спасибо, теперь я лучше понимаю."],
 ["Che cosa vorrebbe fare?", "E che cosa preferisce fare?", "Grazie, ora è più chiaro."], ["O que você gostaria de fazer?", "E o que prefere fazer?", "Valeu, agora ficou mais claro."]]},
 can:{rows:[0,3],cues:[["اسأل إن كان بإمكانك فعل ذلك","Ask whether you can do it"],["اسأل إن كان ممكنًا هنا تحديدًا","Ask whether you can do it here"]],lines:[
 ["Is there something you’d like to ask?","It depends on the location. Could you be more specific?","Let’s check how it works here."],
 ["Vous avez une question ?","Ça dépend du lieu. Vous pouvez préciser ?","Vérifions comment ça se passe ici."],
 ["¿Tiene alguna pregunta?","Depende del lugar. ¿Puede concretar?","Veamos cómo funciona aquí."],
 ["Möchten Sie etwas fragen?","Das hängt vom Ort ab. Können Sie genauer sein?","Schauen wir, wie es hier funktioniert."],
 ["Bir sorunuz var mı?","Bu, yere göre değişir. Daha açık sorabilir misiniz?","Buradaki duruma bakalım."],
 ["У вас есть вопрос?","Это зависит от места. Уточните, пожалуйста.","Давайте уточним, как это устроено здесь."],
 ["Ha una domanda?", "Dipende dal posto. Può essere più preciso?", "Vediamo come funziona qui."], ["Você tem alguma pergunta?", "Depende do lugar. Pode explicar melhor?", "Vamos ver como funciona aqui."]]},
 timing:{rows:[0,2],cues:[["اسأل عن الوقت المناسب","Ask about the timing"],["اقترح الغد","Suggest tomorrow"]],lines:[
 ["What would you like to know?","Today may be difficult. Is there another day that works?","Let me check tomorrow’s schedule."],
 ["Qu’aimeriez-vous savoir ?","Aujourd’hui, ça risque d’être difficile. Un autre jour vous conviendrait ?","Je vais vérifier le planning de demain."],
 ["¿Qué le gustaría saber?","Hoy puede ser complicado. ¿Le va bien otro día?","Voy a consultar la agenda de mañana."],
 ["Was möchten Sie wissen?","Heute könnte es schwierig sein. Passt Ihnen ein anderer Tag?","Ich sehe im Kalender für morgen nach."],
 ["Ne öğrenmek istersiniz?","Bugün zor olabilir. Başka bir gün size uyar mı?","Yarının programına bakayım."],
 ["Что вы хотите узнать?","Сегодня может не получиться. Вам подойдёт другой день?","Я посмотрю расписание на завтра."],
 ["Che cosa vorrebbe sapere?", "Oggi potrebbe essere difficile. Le va bene un altro giorno?", "Controllo l’agenda per domani."], ["O que gostaria de saber?", "Hoje pode ser difícil. Outro dia funciona para você?", "Vou conferir o horário de amanhã."]]},
 help:{rows:[0,3],cues:[["اشرح ما تحتاج إليه واطلب المساعدة","Explain what you need and ask for help"],["اسأل من أين تبدأ","Ask what the first step is"]],lines:[
 ["How can I help?","Of course. What would you like to know first?","Let’s take it one step at a time."],
 ["Comment puis-je vous aider ?","Bien sûr. Qu’aimeriez-vous savoir pour commencer ?","Allons-y étape par étape."],
 ["¿En qué puedo ayudarle?","Claro. ¿Qué quiere saber primero?","Vamos paso a paso."],
 ["Wie kann ich Ihnen helfen?","Natürlich. Was möchten Sie zuerst wissen?","Gehen wir Schritt für Schritt vor."],
 ["Nasıl yardımcı olabilirim?","Elbette. Önce neyi öğrenmek istersiniz?","Adım adım ilerleyelim."],
 ["Чем могу помочь?","Конечно. Что вы хотите узнать в первую очередь?","Давайте разберёмся шаг за шагом."],
 ["Come posso aiutarla?", "Certo. Che cosa vorrebbe sapere per prima cosa?", "Facciamo un passo alla volta."], ["Como posso ajudar?", "Claro. O que gostaria de saber primeiro?", "Vamos por partes."]]},
 change:{rows:[2,3],cues:[["قل ما ستحاول فعله أولًا","Say what you’ll try first"],["وضّح أنه لا بأس إن تعذّر فعله اليوم","Say it’s okay if it can’t be done today"]],lines:[
 ["What will you try first?","Does it have to be done today?","Understood. We can be flexible."],
 ["Qu’allez-vous essayer en premier ?","Est-ce qu’il faut le faire aujourd’hui ?","D’accord, on peut s’adapter."],
 ["¿Qué va a intentar primero?","¿Tiene que hacerlo hoy?","De acuerdo, podemos adaptarnos."],
 ["Was möchten Sie zuerst versuchen?","Muss das heute erledigt werden?","Verstanden, wir können flexibel bleiben."],
 ["Önce neyi deneyeceksiniz?","Bugün yapılması şart mı?","Anladım, esnek olabiliriz."],
 ["Что вы попробуете сделать сначала?","Обязательно сделать это сегодня?","Понятно. Мы можем подстроиться."],
 ["Che cosa proverà a fare per prima cosa?", "È necessario farlo oggi?", "Va bene, possiamo adattarci."], ["O que vai tentar fazer primeiro?", "Precisa ser hoje?", "Entendi. Podemos nos adaptar."]]}
};
const goalNames={intent:["الرغبة","Expressing a preference"],can:["الإمكانية","Asking what is possible"],timing:["الموعد","Arranging a time"],help:["المساعدة","Asking for help"],change:["الأولوية","Setting priorities"]};
const authoredById=new Map(authored.scenes.map((item,i)=>[item.id,{...item,i}]));
const scenes=lessons.map(lesson=>{
 const [unit,,,,,,meta]=lesson,{serial,chapter,actions,skillId,chapterAr,chapterEn}=meta;
 const originalItem=authoredById.get(serial%50===1?original[chapter]:"");
 const f=frames[skillId];
 return {id:originalItem?.id||unit,serial,chapter,actions,skillId,originalItem,
  label:originalItem?.label||[actions[0]+" · "+goalNames[skillId][0],actions[1]+" · "+goalNames[skillId][1]],
  role:originalItem?.role||[chapterAr+" · "+actions[0],chapterEn+" · "+actions[1]],
  steps:originalItem?.steps||f.cues};
});
const lookup=new Map(scenes.map((s,i)=>[s.id,i]));
function dialogue(item,code){
 const col=locales.findIndex(l=>l[0]===code);
 if(col<0||!item)return null;
 if(item.originalItem)return authored.scripts[code][item.originalItem.i];
 const f=frames[item.skillId];
 const [opening,follow,ending]=f.lines[col];
 const examples=exampleRows(item.skillId,item.actions);
 return [[settings[item.chapter][col]+" "+opening,examples[f.rows[0]][col+1]],[follow,examples[f.rows[1]][col+1]],ending];
}
const digits=value=>String(value||"").replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
const normal=value=>digits(value).toLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replace(/[أإآٱ]/g,"ا").replace(/[ىی]/g,"ي").replace(/ة/g,"ه").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const searchIndex=new Map(locales.map(([code],i)=>[code,scenes.map(item=>normal([item.id,...item.label,...item.role,item.actions[i+1]].join(" ")))]));
function find(query,chapter,code){
 const q=normal(query), tokens=q.split(" "), texts=searchIndex.get(code)||searchIndex.get("en");
 return scenes.filter((item,i)=>(!chapter||chapter===item.chapter)&&(!q||(/^\d+$/.test(q)?item.serial===Number(q):tokens.every(word=>texts[i].includes(word)))));
}
const api={locales,scenes,lookup,chapters,dialogue,find};
if(cjs)module.exports=api;else root.NABDLinguaDialogueCatalog=api;
})(typeof window==="undefined"?null:window);
