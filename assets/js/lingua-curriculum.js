/* Assemble short, goal-based exercises from authored, aligned multilingual phrases. */
(function(root){
"use strict";
const common=typeof module==="object"&&module.exports;
const base=common?require("./lingua-general-data.js"):root.NABDLinguaGeneral;
const situations=common?require("./lingua-situations.js"):root.NABDLinguaSituations;
const extra=common?require("./lingua-it-pt.js"):root.NABDLinguaItPt;
if(!base||!situations||!extra)return;
const skills=[
["intent","التعبير عن الرغبة","Express intent","عبّر عمّا تريد أو لا تريد فعله، وما تفضّله.","Say what you want, do not want or prefer to do.",[
["أودّ %s.","أريد %s.","لا أريد %s.","أفضّل %s."],
["I’d like to %s.","I want to %s.","I don’t want to %s.","I prefer to %s."],
["J’aimerais %s.","Je veux %s.","Je ne veux pas %s.","Je préfère %s."],
["Me gustaría %s.","Quiero %s.","No quiero %s.","Prefiero %s."],
["Ich würde gern %s.","Ich möchte %s.","Ich möchte nicht %s.","Ich würde lieber %s."],
["%s isterim.","%s istiyorum.","%s istemiyorum.","%s benim tercihim."],
["Я хотел бы %s.","Я хочу %s.","Я не хочу %s.","Я предпочитаю %s."]
]],
["can","السؤال عن الإمكانية","Ask if it’s possible","اسأل إن كان بإمكانك فعل شيء، ثم تدرّب على الإثبات والنفي.","Ask whether something is possible, then practise saying what you can and cannot do.",[
["هل يمكنني %s؟","أستطيع %s.","لا أستطيع %s.","هل يمكنني %s هنا؟"],
["Can I %s?","I can %s.","I can’t %s.","Can I %s here?"],
["Est-ce que je peux %s ?","Je peux %s.","Je ne peux pas %s.","Est-ce que je peux %s ici ?"],
["¿Puedo %s?","Puedo %s.","No puedo %s.","¿Puedo %s aquí?"],
["Kann ich %s?","Ich kann %s.","Ich kann nicht %s.","Kann ich hier %s?"],
["%s mümkün mü?","%s benim için mümkün.","%s benim için mümkün değil.","Burada %s mümkün mü?"],
["Я могу %s?","Я могу %s.","Я не могу %s.","Здесь я могу %s?"]
]],
["timing","الاتفاق على الوقت","Arrange the timing","تدرّب على السؤال عن الوقت المناسب واقتراح اليوم أو الغد.","Ask about timing and practise suggesting today or tomorrow.",[
["متى يمكنني %s؟","هل يمكنني %s اليوم؟","هل يمكنني %s غدًا؟","هل يمكنني %s لاحقًا؟"],
["When can I %s?","Can I %s today?","Can I %s tomorrow?","Can I %s later?"],
["Quand puis-je %s ?","Est-ce que je peux %s aujourd’hui ?","Est-ce que je peux %s demain ?","Est-ce que je peux %s plus tard ?"],
["¿Cuándo puedo %s?","¿Puedo %s hoy?","¿Puedo %s mañana?","¿Puedo %s más tarde?"],
["Wann kann ich %s?","Kann ich heute %s?","Kann ich morgen %s?","Kann ich später %s?"],
["Ne zaman %s mümkün?","Bugün %s mümkün mü?","Yarın %s mümkün mü?","Daha sonra %s mümkün mü?"],
["Когда я смогу %s?","Я могу %s сегодня?","Я могу %s завтра?","Я могу %s позже?"]
]],
["help","طلب المساعدة والتوضيح","Ask for help & guidance","اشرح ما تحتاج إليه، واطلب مساعدة أو اقتراحًا أو معلومات إضافية.","Explain what you need and ask for help, guidance or information.",[
["أحتاج إلى %s. هل يمكنك مساعدتي؟","أودّ %s. من يمكنه مساعدتي؟","أريد %s. بماذا تنصحني؟","أحتاج إلى %s. ما الخطوة الأولى؟"],
["I need to %s. Could you help me?","I’d like to %s. Who can help me?","I want to %s. What do you suggest?","I need to %s. What’s the first step?"],
["J’ai besoin de %s. Vous pouvez m’aider ?","J’aimerais %s. Qui peut m’aider ?","Je veux %s. Que me conseillez-vous ?","J’ai besoin de %s. Quelle est la première étape ?"],
["Necesito %s. ¿Puede ayudarme?","Me gustaría %s. ¿Quién puede ayudarme?","Quiero %s. ¿Qué me recomienda?","Necesito %s. ¿Cuál es el primer paso?"],
["Ich muss %s. Können Sie mir helfen?","Ich würde gern %s. Wer kann mir helfen?","Ich möchte %s. Was raten Sie mir?","Ich muss %s. Was ist der erste Schritt?"],
["%s istiyorum. Bana yardım eder misiniz?","%s istiyorum. Bana kim yardım edebilir?","%s istiyorum. Ne önerirsiniz?","%s benim için önemli. İlk adım nedir?"],
["Мне нужно %s. Вы можете мне помочь?","Я хотел бы %s. Кто может мне помочь?","Я хочу %s. Что вы посоветуете?","Мне нужно %s. Какой первый шаг?"]
]],
["change","تغيير القرار وتحديد الأولوية","Change your plan & priorities","تدرّب على قول إن الأمر ليس عاجلًا، أو إنك غيّرت قرارك أو ستفعله أولًا.","Say it isn’t urgent, explain a change of mind or say what you’ll do first.",[
["لا أحتاج إلى %s الآن.","في الواقع أودّ %s.","سأحاول %s أولًا.","لا مشكلة إن تعذّر عليّ %s اليوم."],
["I don’t need to %s right now.","Actually, I’d like to %s.","I’ll start by trying to %s.","It’s okay if I can’t %s today."],
["Je n’ai pas besoin de %s maintenant.","En fait, j’aimerais %s.","Je vais d’abord essayer de %s.","Ce n’est pas grave si je ne peux pas %s aujourd’hui."],
["No necesito %s ahora mismo.","En realidad, me gustaría %s.","Primero voy a intentar %s.","No pasa nada si hoy no puedo %s."],
["Ich muss jetzt nicht %s.","Eigentlich würde ich gern %s.","Ich versuche zuerst, Folgendes zu tun: %s.","Es ist in Ordnung, wenn ich heute nicht %s kann."],
["Şu an %s gerekmiyor.","Aslında %s istiyorum.","Önce şunu deneyeceğim: %s.","Bugün %s mümkün olmazsa sorun değil."],
["Мне не нужно %s прямо сейчас.","Вообще-то я хотел бы %s.","Сначала я попробую %s.","Ничего страшного, если сегодня мне не удастся %s."]
]]
];
const legacy=Object.freeze({intro:"introductions",appointments:"plans",transit:"transport",coffee:"cafe",clothes:"shopping",campus:"study"});
const starters=new Map(base.lessons.map(l=>[l[0],l]));
const chapters=situations.map(([id,ar,en])=>({id,ar,en,units:[]}));
const lessons=[];
function fill(text,chunk){
 const out=text.replace("%s",()=>chunk);
 return out[0].toUpperCase()+out.slice(1);
}
const framesBySkill=new Map(skills.map(skill=>[skill[0],[...skill[5],...extra.frames[skill[0]]]]));
function exampleRows(skillId,action){
 return [0,1,2,3].map(row=>framesBySkill.get(skillId).map((language,col)=>fill(language[row],action[col])));
}
for(const [i,[chapter,chapterAr,chapterEn,actions]] of situations.entries()){
 for(const [actionIndex,original] of actions.entries()){
  const action=[...original,...extra.actions[chapter][actionIndex]];
  for(const [skillIndex,[skillId,skillAr,skillEn,goalAr,goalEn]] of skills.entries()){
   const serial=lessons.length+1, id=chapter+"-"+String(actionIndex+1).padStart(2,"0")+"-"+skillId;
   const meta={chapter,serial,skillId,actions:action,chapterAr,chapterEn};
   let lesson;
   const retained=actionIndex===0&&skillIndex===0&&starters.get(legacy[chapter]);
   if(retained){
    lesson=[...retained.slice(0,5),retained[5].map((row,j)=>[...row,...extra.starters[retained[0]][j].split("|")]),{...meta,starter:true}];
   }else{
    lesson=[id,skillAr+" · "+action[0],skillEn+" · "+action[1],goalAr,goalEn,null,meta];
    Object.defineProperty(lesson,5,{get:()=>exampleRows(skillId,action)});
   }
   lessons.push(lesson);chapters[i].units.push(lesson);
  }
 }
}
const index=new Map(lessons.map((l,i)=>[l[0],i]));
const result={locales:[...base.locales,...extra.locales],lessons,chapters,index,exampleRows};
if(common)module.exports=result;else root.NABDLinguaCurriculum=Object.freeze(result);
})(typeof window!=="undefined"?window:globalThis);
