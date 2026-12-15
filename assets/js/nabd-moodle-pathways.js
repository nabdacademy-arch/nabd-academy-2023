/* Presentation only: course eligibility comes from Moodle's existing scoped query. */
(function(root){
"use strict";
const priorities={
 pharmacy:[["science-general-chemistry","biochemistry","medical-terminology","physiology","med-evidence-reading"],["biochemistry","med-evidence-reading","physiology","science-general-chemistry","medical-terminology"]],
 pharmd:[["medical-terminology","physiology","biochemistry","science-general-chemistry","med-evidence-reading"],["med-evidence-reading","physiology","biochemistry","medical-terminology","science-general-chemistry"]],
 medicine:[["med-cell-tissue-foundations","medical-terminology","general-anatomy","physiology","biochemistry","pathology","med-evidence-reading"],["med-evidence-reading","pathology","physiology","med-cell-tissue-foundations","general-anatomy","biochemistry","medical-terminology"]],
 dentistry:[["medical-terminology","general-anatomy","dental-anatomy-morphology","dental-oral-tissues-development","dental-material-properties","dental-community-oral-health","dental-imaging-diagram-reading"],["dental-anatomy-morphology","dental-oral-tissues-development","dental-material-properties","dental-community-oral-health","dental-imaging-diagram-reading","general-anatomy","medical-terminology"]],
 nursing:[["medical-terminology","physiology","general-anatomy","nursing-patient-safety-quality","nursing-team-communication","nursing-person-centred-foundations","nursing-documentation-literacy"],["nursing-patient-safety-quality","nursing-team-communication","nursing-person-centred-foundations","nursing-documentation-literacy","physiology","general-anatomy","medical-terminology"]],
 physiotherapy:[["general-anatomy","physiology","physio-kinesiology","physio-function-participation","physio-evidence-rehabilitation","physio-biomechanics-gait","physio-exercise-adaptation"],["physio-kinesiology","physio-function-participation","physio-evidence-rehabilitation","physio-biomechanics-gait","physio-exercise-adaptation","physiology","general-anatomy"]],
 psychology:[["psych-learning-memory","psych-lifespan-development","psych-cognition-attention","psych-social-behavior","psych-measurement-foundations","psych-professional-ethics","psych-research-foundations"],["psych-research-foundations","psych-lifespan-development","psych-cognition-attention","psych-social-behavior","psych-measurement-foundations","psych-professional-ethics","psych-learning-memory"]],
 veterinary:[["vet-animal-welfare","vet-comparative-locomotor","vet-general-physiology","vet-domestic-behavior","vet-animal-nutrition-foundations","vet-imaging-documentation","vet-comparative-digestion"],["vet-comparative-locomotor","vet-general-physiology","vet-domestic-behavior","vet-animal-nutrition-foundations","vet-imaging-documentation","vet-comparative-digestion","vet-animal-welfare"]],
 "natural-sciences":[["science-general-chemistry","science-life-physics","med-cell-tissue-foundations","science-inheritance-foundations","science-ecology-data","biochemistry","biostatistics-data-analysis"],["biostatistics-data-analysis","science-ecology-data","science-inheritance-foundations","science-general-chemistry","science-life-physics","med-cell-tissue-foundations","biochemistry"]]
};
const lessons="learning/#lesson/";
const resources={
 terminology:[lessons+"medical-words","درس مفتوح","Open lesson","فكّ شفرة المصطلح الطبي","Decode a medical term","تدرّب على فهم جذور الكلمات الطبية وبناء معناها.","Practise breaking down medical word roots and meanings."],
 anatomy:[lessons+"anatomical-language","درس مفتوح","Open lesson","لغة التشريح","Anatomical language","راجع الاتجاهات والمستويات التشريحية قبل الانتقال إلى التفاصيل.","Review anatomical directions and planes before moving on to details."],
 heart:[lessons+"circulation","درس مفتوح","Open lesson","رحلة الدم من القلب وإليه","Blood’s journey through the heart","تتبّع الدورة الدموية لربط بنية القلب بوظيفته.","Trace circulation to connect the heart’s structure and function."],
 evidence:[lessons+"evidence","درس مفتوح","Open lesson","اقرأ الدليل قبل النتيجة","Read the evidence before the claim","تدرّب على التمييز بين نتيجة الدراسة وقوة الدليل الذي يسندها.","Practise distinguishing a study’s findings from the strength of the evidence behind them."],
 research:["research-starter-lab.html","مختبر تطبيقي","Practice lab","مختبر الباحث الناشئ","Research starter lab","حوّل سؤالًا من تخصصك إلى مسودة بروتوكول بحث.","Turn a question from your field into a draft research protocol."],
 histology:["health-campus/medicine-histology.html","درس مفتوح","Open lesson","عيْن على النسيج","An eye on histology","تدرّب على ربط مظهر النسيج بوظيفته.","Practise linking tissue appearance to function."],
 tooth:["health-campus/dentistry-tooth.html","درس مصوّر","Illustrated lesson","من سطح السن إلى اللب","From tooth surface to pulp","تعرّف على طبقات السن وعلاقاتها التشريحية.","Explore tooth layers and their anatomical relationships."],
 atlas:["health-campus/dentistry.html#dentistry-atlas","مرجع مصوّر","Illustrated reference","أطلس نبض لأساسيات طب الأسنان","NABD fundamentals of dentistry atlas","ارجع إلى الرسوم والفصول لمراجعة أساسيات التخصص.","Use illustrations and chapters to review core dental concepts."],
 nurse:["health-campus/nursing.html#curriculum","خريطة تخصص","Specialty map","موضوعات التمريض","Nursing topics","استكشف موضوعات التخصص ونواتج التعلّم المنشورة.","Explore published nursing topics and learning outcomes."],
 physio:["health-campus/physiotherapy.html#curriculum","خريطة تخصص","Specialty map","موضوعات العلاج الطبيعي","Physiotherapy topics","استكشف محاور التخصص وما ترتبط به من مهارات تطبيقية.","Explore the specialty’s topics and associated applied skills."],
 psych:["health-campus/psychology.html#curriculum","خريطة تخصص","Specialty map","موضوعات علم النفس والصحة النفسية","Psychology and mental health topics","ابدأ من خريطة الموضوعات ونواتج التعلّم في تخصصك.","Start with your specialty’s topics and learning outcomes."],
 vet:["health-campus/veterinary.html#curriculum","خريطة تخصص","Specialty map","موضوعات الطب البيطري","Veterinary medicine topics","اربط دراستك بمحاور الطب البيطري المنشورة في الأكاديمية.","Map your study to the academy’s published veterinary topics."]
};
const picks={
 pharmacy:[["terminology","evidence","research"],["evidence","research"]],
 pharmd:[["terminology","heart","evidence"],["evidence","research","heart"]],
 medicine:[["anatomy","histology","terminology"],["histology","evidence","research"]],
 dentistry:[["tooth","atlas","anatomy"],["atlas","tooth","research"]],
 nursing:[["nurse","terminology","heart"],["nurse","evidence","research"]],
 physiotherapy:[["physio","anatomy","heart"],["physio","evidence","research"]],
 psychology:[["psych","evidence","research"],["psych","research","evidence"]],
 veterinary:[["vet","evidence","research"],["vet","research","evidence"]],
 "natural-sciences":[["evidence","research"],["research","evidence"]]
};
const pick=(ar,en,lang)=>lang==="en"?en:ar;
const owns=(o,k)=>Object.hasOwn(o,k);
function build(path,courses,enrollments,lang){
 const major=path?.major_code,year=path?.academic_year;
 if(!owns(priorities,major)||!Number.isInteger(year)||year<1||year>8)return null;
 const stage=year<=2?0:1;
 const priority=priorities[major][stage];
 const enrolled=new Set((enrollments||[]).map(e=>e.course_id));
 const order=c=>{const n=priority.indexOf(c.slug);return n===-1?priority.length:n;};
 const ordered=[...(courses||[])].sort((a,b)=>Number(enrolled.has(b.id))-Number(enrolled.has(a.id))||order(a)-order(b));
 const firstSuggested=ordered.find(c=>!enrolled.has(c.id)&&priority.includes(c.slug))?.id??null;
 const recommendations=picks[major][stage].map(key=>{
  const [href,kindAr,kindEn,titleAr,titleEn,descAr,descEn]=resources[key];
  return {href,kind:pick(kindAr,kindEn,lang),title:pick(titleAr,titleEn,lang),description:pick(descAr,descEn,lang)};
 });
 return {ordered,firstSuggested,recommendations};
}
const api=Object.freeze({build});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.NABDMoodlePathways=api;
})(typeof window!=="undefined"?window:globalThis);
