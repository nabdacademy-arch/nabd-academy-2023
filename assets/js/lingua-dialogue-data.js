/* Short, scripted everyday conversations. Each turn is [partner line, model answer]. */
(function(root){
"use strict";
const scenes=[
 {id:"cafe",label:["في المقهى","At a café"],role:["أنت الزبون، وشريك التدريب موظف المقهى.","You are the customer; your practice partner works at the café."],steps:[
  ["اطلب شايًا، من فضلك.","Order tea politely."],["اطلب أن تأخذ الشاي معك.","Ask for the tea to go."]]},
 {id:"station",label:["محطة القطار","At the train station"],role:["أنت المسافر، وشريك التدريب موظف المحطة.","You are travelling; your practice partner works at the station."],steps:[
  ["اطلب تذكرة واحدة إلى وسط المدينة.","Ask for one ticket to the city centre."],["اسأل عن الرصيف الذي يغادر منه القطار.","Ask which platform the train leaves from."]]},
 {id:"library",label:["في المكتبة","At the library"],role:["أنت الزائر، وشريك التدريب أمين المكتبة.","You are the visitor; your practice partner is the librarian."],steps:[
  ["قل إنك تبحث عن كتاب لتعلّم اللغة.","Say that you are looking for a language textbook."],["اسأل إن كان بإمكانك استعارة الكتاب.","Ask if you can borrow the book."]]}
];
const scripts={
 en:[
  [["Hello! What would you like to drink?","I'd like a tea, please."],["Of course. Is that for here or to go?","To go, please."],"Here you are. Have a nice day!"],
  [["Good morning. How can I help?","One ticket to the city centre, please."],["Here is your ticket. Anything else?","Which platform does the train leave from?"],"Platform three. Have a good trip!"],
  [["Hello! What are you looking for?","I'm looking for a language textbook."],["Here is a beginner's book.","Can I borrow this book?"],"Yes. You can keep it for two weeks."]],
 fr:[
  [["Bonjour ! Qu'est-ce que vous voulez boire ?","Je voudrais un thé, s'il vous plaît."],["Bien sûr. Sur place ou à emporter ?","À emporter, s'il vous plaît."],"Voilà. Bonne journée !"],
  [["Bonjour. Je peux vous aider ?","Un billet pour le centre-ville, s'il vous plaît."],["Voici votre billet. Autre chose ?","De quel quai part le train ?"],"Du quai trois. Bon voyage !"],
  [["Bonjour ! Qu'est-ce que vous cherchez ?","Je cherche un manuel de langue."],["Voici un manuel pour débutants.","Est-ce que je peux emprunter ce livre ?"],"Oui. Vous pouvez le garder deux semaines."]],
 es:[
  [["¡Hola! ¿Qué le gustaría tomar?","Me gustaría un té, por favor."],["Claro. ¿Para tomar aquí o para llevar?","Para llevar, por favor."],"Aquí tiene. ¡Que tenga un buen día!"],
  [["Buenos días. ¿En qué puedo ayudarle?","Un billete para el centro, por favor."],["Aquí tiene su billete. ¿Algo más?","¿De qué andén sale el tren?"],"Del andén tres. ¡Buen viaje!"],
  [["¡Hola! ¿Qué está buscando?","Busco un manual de idiomas."],["Aquí tiene un manual para principiantes.","¿Puedo llevarme este libro prestado?"],"Sí. Puede quedárselo dos semanas."]],
 de:[
  [["Guten Tag! Was möchten Sie trinken?","Ich hätte gern einen Tee, bitte."],["Gerne. Für hier oder zum Mitnehmen?","Zum Mitnehmen, bitte."],"Hier, bitte. Einen schönen Tag noch!"],
  [["Guten Morgen. Wie kann ich Ihnen helfen?","Eine Fahrkarte ins Stadtzentrum, bitte."],["Hier ist Ihre Fahrkarte. Sonst noch etwas?","Von welchem Gleis fährt der Zug ab?"],"Von Gleis drei. Gute Fahrt!"],
  [["Guten Tag! Was suchen Sie?","Ich suche ein Sprachlehrbuch."],["Hier ist ein Lehrbuch für Anfänger.","Kann ich dieses Buch ausleihen?"],"Ja. Sie können es zwei Wochen behalten."]],
 tr:[
  [["Merhaba! Ne içmek istersiniz?","Bir çay alabilir miyim, lütfen?"],["Tabii. Burada mı içeceksiniz, paket mi olsun?","Paket olsun, lütfen."],"Buyurun. İyi günler!"],
  [["Günaydın. Nasıl yardımcı olabilirim?","Şehir merkezine bir bilet, lütfen."],["Biletiniz burada. Başka bir isteğiniz var mı?","Tren hangi perondan kalkıyor?"],"Üçüncü perondan. İyi yolculuklar!"],
  [["Merhaba! Ne arıyorsunuz?","Bir dil öğrenme kitabı arıyorum."],["İşte yeni başlayanlar için bir kitap.","Bu kitabı ödünç alabilir miyim?"],"Evet. Kitap iki hafta sizde kalabilir."]],
 ru:[
  [["Здравствуйте! Что будете пить?","Мне чай, пожалуйста."],["Конечно. Здесь или с собой?","С собой, пожалуйста."],"Вот ваш чай. Хорошего дня!"],
  [["Доброе утро. Чем могу помочь?","Один билет до центра, пожалуйста."],["Вот ваш билет. Что-нибудь ещё?","С какой платформы отправляется поезд?"],"С третьей платформы. Счастливого пути!"],
  [["Здравствуйте! Что вы ищете?","Я ищу учебник по иностранному языку."],["Вот учебник для начинающих.","Можно взять эту книгу домой?"],"Да. Можете взять её на две недели."]]
};
if(typeof module==="object"&&module.exports)module.exports={scenes,scripts};
else root.NABDLinguaDialogues={scenes,scripts};
})(typeof window==="undefined"?null:window);
