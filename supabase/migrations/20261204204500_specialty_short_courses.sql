begin;
-- Four new scope-restricted, self-paced text courses. No changes to enrollment, access policies, exams or certificates.
-- Keep string outline entries for legacy readers; typed lesson entries are read by Moodle's short-course view.
with seed(slug,major,code,title_ar,title_en,description_ar,description_en,modules) as (values
 ('psych-research-foundations','psychology','PSY-F01','مناهج البحث في علم النفس','Research Methods in Psychology','من سؤال قابل للقياس إلى اختيار تصميم وقراءة النتيجة دون مبالغة.','Move from a measurable question to a study design and a defensible conclusion.',$lessons$
[
 "من الفكرة إلى سؤال قابل للقياس",
 "الملاحظة والاستبيان والتجربة",
 "الارتباط والسببية وأمانة الاستنتاج",
 {
  "title": [
   "من الفكرة إلى سؤال قابل للقياس",
   "From an idea to a measurable question"
  ],
  "body": [
   "قولنا «الموسيقى تحسّن التركيز» لا يحدّد ما نقيسه. حوّل الفكرة إلى سؤال: هل يختلف عدد الإجابات الصحيحة في مهمة انتباه مدتها خمس دقائق بين جلسة هادئة وجلسة بموسيقى من دون كلمات؟ هنا نوع الجلسة هو المتغيّر الذي نغيّره، وعدد الإجابات الصحيحة مقياس محدد لأداء المهمة، وليس تعريفًا لكل جوانب التركيز.",
   "ابدأ بتحديد من ستدرس، وما الذي سيتغيّر، وما النتيجة التي ستقيسها وكيف. حتى المقياس المتّسق قد لا يقيس المفهوم الذي نريده: سرعة إنهاء المهمة ليست بالضرورة دقتها.",
   "“Music improves concentration” does not say what to measure. Ask whether the number of correct responses in a five-minute attention task differs between quiet and instrumental-music sessions. Session type is what changes; correct responses measure this task, not every aspect of attention.",
   "Specify the population, what changes, and how you will measure the outcome. A consistent measure can still miss the intended concept: finishing quickly is not the same as answering accurately."
  ],
  "practice": [
   "حوّل «الهاتف يشتّت الطلاب» إلى سؤال قابل للقياس.",
   "Turn “phones distract students” into a measurable question."
  ],
  "answer": [
   "مثال: هل يختلف عدد أخطاء مهمة قراءة مدتها عشر دقائق عندما يكون الهاتف صامتًا على الطاولة مقارنة بوضعه خارج الغرفة؟",
   "Example: Does the number of errors during a ten-minute reading task differ when a silenced phone is on the desk versus outside the room?"
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-1-why-is-research-important",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "الملاحظة والاستبيان والتجربة",
   "Observation, survey and experiment"
  ],
  "body": [
   "الملاحظة تصف ما يحدث في سياق محدد، والاستبيان يجمع ما يبلّغ به المشاركون، والتجربة تقارن نتائج ظروف يغيّرها الباحث. لا تختَر الطريقة لأنها تبدو أكثر علمية؛ اخترها بحسب السؤال. الملاحظة المنظمة تناسب عدّ سلوك ظاهر، والاستبيان يناسب وصف رأي، والتجربة تفيد عند اختبار أثر تغيير محدد.",
   "التوزيع العشوائي على ظروف التجربة يساعد على موازنة فروق المشاركين في المتوسط. وهو ليس أخذ عينة عشوائية من المجتمع؛ أخذ العينة يتعلق بمن يدخل الدراسة وقدرة النتائج على التعميم.",
   "Observation describes behavior in a setting; surveys collect what participants report; experiments compare conditions the researcher changes. Use structured observation to count visible behavior, a survey to describe opinions, and an experiment to test a specific change.",
   "Random assignment helps balance participant differences across experimental conditions on average. Random sampling is different: it concerns who enters the study and whether results generalize."
  ],
  "practice": [
   "تريد وصف آراء الطلاب في توقيت المحاضرات لا قياس أثره على درجاتهم. ما الطريقة الأقرب؟",
   "You want to describe students’ opinions about lecture timing, not its effect on grades. Which method fits?"
  ],
  "answer": [
   "استبيان بأسئلة محايدة وعينة مناسبة؛ لا تستنتج منه أثر التوقيت على التحصيل.",
   "A neutrally worded survey with an appropriate sample. It cannot establish an effect on performance."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "الارتباط والسببية وأمانة الاستنتاج",
   "Correlation, causation and responsible conclusions"
  ],
  "body": [
   "إذا ترافق قِصر النوم مع انخفاض درجات عيّنة، فهذا لا يثبت أنه سبّب الانخفاض. ضغط الدراسة قد يؤثر في الاثنين، وقد تسبق صعوبة المساق تغيّر النوم. اذكر نوع الدراسة والعينة واتجاه العلاقة، ثم اكتب ما لا يمكن حسمه.",
   "عند تصميم نشاط طلابي لا تطلب معلومات حساسة بلا ضرورة. وضّح هدف المشاركة، واترك قبولها اختياريًا، واستشر المشرف بشأن الموافقة الأخلاقية قبل أي جمع حقيقي للبيانات. المثال هنا للتدريب على القراءة لا لتجنيد مشاركين.",
   "If shorter sleep accompanies lower grades in a sample, that alone does not establish causation. Study pressure could affect both, or course difficulty could precede changes in sleep. State the design, sample and direction of association, then acknowledge what remains unknown.",
   "Avoid unnecessary sensitive data in student projects. Explain participation, make it voluntary, and consult your supervisor about ethics approval before real data collection. This example is for interpretation practice, not recruitment."
  ],
  "practice": [
   "أعد صياغة «قلة النوم تُسقط علامات الطلاب» إذا كان الدليل استبيانًا واحدًا.",
   "Rewrite “Short sleep lowers grades” if the evidence comes from a single survey."
  ],
  "answer": [
   "في العينة، ارتبط النوم الأقصر بدرجات أقل؛ تصميم الدراسة لا يثبت السبب.",
   "In this sample, shorter sleep was associated with lower grades; the design does not establish causation."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-summary",
  "kind": "nabd-short-lesson-v1"
 }
]
$lessons$::jsonb),
 ('psych-learning-memory','psychology','PSY-F02','التعلّم والذاكرة','Learning and Memory','الاشتراط، والتعلّم بالملاحظة، والترميز والاسترجاع، بتطبيقات دراسية.','Explore conditioning, observational learning, encoding and retrieval through study examples.',$lessons$
[
 "عندما يصبح الصوت إشارة",
 "نتائج السلوك والتعلّم بالملاحظة",
 "الترميز والتخزين والاسترجاع",
 {
  "title": [
   "عندما يصبح الصوت إشارة",
   "When a sound becomes a cue"
  ],
  "body": [
   "في الاشتراط الكلاسيكي (Classical conditioning) نتعلّم علاقة بين منبّهين. صوت تنبيه لا يحمل معنى قد يبدأ باستحضار الترقّب بعد تكرار تزامنه مع بدء نشاط محبّب. السؤال هنا: ما الذي يتنبّأ به الصوت؟ لا: ماذا كسب الشخص بسبب فعل قام به؟",
   "يمكن أن تشبه أصوات جديدة الإشارة الأصلية فتثير استجابة مشابهة، وهذه فكرة التعميم. والتمييز يعني أن يتعلّم الشخص الاستجابة للإشارة المعنية دون إشارات أخرى تشبهها.",
   "Classical conditioning involves learning that one stimulus predicts another. A previously neutral chime can begin to evoke anticipation after repeatedly preceding an enjoyable activity. Ask what the chime predicts, not what the learner earned by acting.",
   "Generalization occurs when similar cues evoke a similar response. Discrimination means learning to respond differently to the relevant cue and similar alternatives."
  ],
  "practice": [
   "صار الطالب يتوقّع بداية النقاش بعد سماع نغمة المنصة. ما الارتباط الذي تعلّمه؟",
   "A student expects a discussion when the platform tone plays. What association was learned?"
  ],
  "answer": [
   "النغمة تتنبأ ببدء النقاش، فصار ظهورها يستحضر الترقّب.",
   "The tone predicts the discussion, so it now evokes anticipation."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/6-1-what-is-learning",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "نتائج السلوك والتعلّم بالملاحظة",
   "Consequences and observational learning"
  ],
  "body": [
   "في الاشتراط الإجرائي (Operant conditioning) تتغيّر احتمالية سلوك بحسب ما يتبعه. التعزيز يعني أن السلوك ازداد لاحقًا؛ لا يكفي أن يسمّي المعلّم شيئًا «مكافأة». مثال: إذا زادت المشاركة بعد ملاحظات مشجّعة، فقد عملت الملاحظات تعزيزًا في هذا المثال.",
   "وفي التعلّم بالملاحظة قد يتعلّم الطالب طريقة بناء خريطة مفاهيم بمراقبة زميل، قبل أن يجرّب بنفسه. ما تعلّمه لا يظهر بالضرورة فورًا في سلوكه؛ القدرة على الوصف والتطبيق تُختبر بأكثر من مجرد المشاهدة.",
   "In operant conditioning, consequences influence how likely a behavior is to recur. Reinforcement means a later increase in behavior; calling something a reward is not enough. If participation increases after encouraging feedback, the feedback acted as reinforcement in this example.",
   "Through observation, a student may learn how to build a concept map by watching a peer before trying it. What was learned may not show immediately. Explaining and applying the method provide stronger evidence than watching alone."
  ],
  "practice": [
   "شاهدت زميلة ترتّب أفكارها بخريطة، ثم استخدمت طريقتها في موضوع آخر. ما نوع التعلّم الأوضح؟",
   "A student watches a peer create a concept map, then uses that method for another topic. Which kind of learning stands out?"
  ],
  "answer": [
   "التعلّم بالملاحظة؛ اكتسبت طريقة العمل من نموذج ثم طبّقتها في حالة جديدة.",
   "Observational learning: the student acquired a method from a model, then applied it in a new case."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/6-introduction",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "الترميز والتخزين والاسترجاع",
   "Encoding, storage and retrieval"
  ],
  "body": [
   "ترميز المعلومة هو تحويلها إلى شكل قابل للتذكّر؛ التخزين بقاؤها عبر الزمن؛ والاسترجاع الوصول إليها عند الحاجة. معرفة الإجابة حين تراها (Recognition) تختلف عن توليدها بلا خيارات (Recall). لهذا لا تكفي سهولة قراءة الصفحة دليلًا على القدرة على استحضار ما فيها.",
   "جرّب نشاطًا قصيرًا: اقرأ فقرة، أغلقها، واكتب الفكرة مع مثال جديد. ارجع إلى المصدر لتصحيح ما فاتك، ثم كرّر الاسترجاع في جلسة لاحقة. قارن دقّتك في التذكّر بدل عدد مرات القراءة.",
   "Encoding makes information available to memory, storage preserves it over time, and retrieval brings it back when needed. Recognizing an answer when you see it differs from recalling it without choices. A familiar-looking page is not proof that you can produce its key idea.",
   "Read a paragraph, close it, and write the main idea with a new example. Check the source and correct what you missed, then try recall in a later session. Compare the accuracy of what you retrieve rather than how many times you read."
  ],
  "practice": [
   "عرفت تعريفًا في قائمة خيارات لكنك لم تستطع كتابته من الذاكرة. ما العمليتان المختلفتان؟",
   "You identify a definition among choices but cannot write it unaided. Which two processes differ?"
  ],
  "answer": [
   "نجح التعرّف، بينما تعذّر الاستدعاء من دون خيارات.",
   "Recognition succeeded; recall without the options did not."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/8-1-how-memory-functions",
  "kind": "nabd-short-lesson-v1"
 }
]
$lessons$::jsonb),
 ('vet-animal-welfare','veterinary','VET-F01','أساسيات الرفق بالحيوان وتقييم رفاهيته','Animal Welfare Foundations','مبادئ الرفاه، والملاحظة السلوكية المنظمة، وتقييم البيئة بحالات تعليمية.','Learn welfare principles, structured observation and environmental assessment through cases.',$lessons$
[
 "الرفاه حالة الحيوان، لا وصف المكان",
 "ملاحظة السلوك دون قراءة النوايا",
 "البيئة ومؤشرات الحيوان",
 {
  "title": [
   "الرفاه حالة الحيوان، لا وصف المكان",
   "Welfare describes the animal, not the facility"
  ],
  "body": [
   "وجود مأوى لا يكفي للحكم على رفاه الحيوان. اسأل كيف ينعكس المأوى فعليًا على الراحة والسلوك والقدرة على الراحة أو الابتعاد عن مصدر توتر. الرفاه يشمل الحال البدنية والنفسية، وليس غياب المرض وحده.",
   "تفيد الحريات الخمس في ترتيب المشاهدة: التغذية والماء، والراحة البيئية، والصحة، والسلوك الطبيعي، وتقليل الخوف والضيق. هي إطار للمراجعة، لا نتيجة تُستخرج من ملاحظة واحدة.",
   "A shelter does not prove good welfare. Ask whether the animal can actually rest comfortably or move away from a stressor. Welfare concerns physical and mental state, not merely the absence of disease.",
   "The Five Freedoms offer a way to organize observations: nutrition and water, comfort, health, normal behavior, and minimizing fear and distress. They guide review; a single observation cannot settle the result."
  ],
  "practice": [
   "في حظيرة جماعية حوض ماء، لكن حيوانًا واحدًا يمنع البقية من الاقتراب. ما الفرق بين وصف المورد وتقييم الرفاه؟",
   "A group enclosure has a water trough, but one animal blocks the others. How does provision differ from welfare assessment?"
  ],
  "answer": [
   "وجود الحوض يصف المورد؛ القدرة الفعلية على الوصول إليه هي المعلومة التي نحتاجها قبل الحكم.",
   "A trough is the resource; actual access to it is what needs evaluation."
  ],
  "source": "https://www.woah.org/en/what-we-do/animal-health-and-welfare/animal-welfare/",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "ملاحظة السلوك دون قراءة النوايا",
   "Observe behavior without reading intentions"
  ],
  "body": [
   "السجل القابل للمراجعة يصف ما رآه الملاحظ: «ابتعد القط عند اقتراب شخص غير مألوف، وبقي خلف الحاجز عشر دقائق». أما «القط عنيد» فوسم لا يحدّد سلوكًا ولا سياقًا. سجّل النوع والسياق والوقت وما سبق السلوك وما تلاه.",
   "قارن السلوك في أوقات مناسبة متعددة بدل استنتاج الحالة من لقطة واحدة. اربط الملاحظة بمعرفة سلوك النوع وبظروف الحيوان الفردية. تدوين الملاحظة لا يجيز تشخيص حالة أو استبدال تقييم الطبيب البيطري.",
   "A reviewable record describes what was seen: “The cat moved away when an unfamiliar person approached and stayed behind the barrier for ten minutes.” “The cat is stubborn” names no observable behavior or context. Note the species, setting, time, and what came before and after.",
   "Compare observations at suitable times rather than relying on one snapshot. Interpret them in light of species-typical behavior and the individual animal’s circumstances, without treating a record as a clinical diagnosis."
  ],
  "practice": [
   "أعد كتابة «الحيوان خائف طوال اليوم» كملاحظة قابلة للتحقق.",
   "Rewrite “The animal is scared all day” as a verifiable observation."
  ],
  "answer": [
   "مثال: خلال رصد عشر دقائق بعد صوت مرتفع، ابتعد الحيوان ولم يعد إلى منطقة الطعام. لا يصف السجل بقية اليوم.",
   "Example: During ten minutes of observation after a loud noise, the animal moved away and did not return to the feeding area. The record does not cover the rest of the day."
  ],
  "source": "https://www.woah.org/en/article/fostering-a-shared-understanding-of-animal-welfare/",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "البيئة ومؤشرات الحيوان",
   "Environment and animal-based indicators"
  ],
  "body": [
   "ميّز بين مؤشر يصف المورد، مثل وجود منطقة ظل، ومؤشر يصف ما يحدث للحيوان، مثل مقدار استخدام الظل والسلوك أثناء الحر. وميّز عنهما مؤشر الإدارة، مثل جدول فحص أنظمة توفير الماء. وجود جدول لا يخبرنا وحده بما حصل فعليًا.",
   "في حالة افتراضية، لاحظ الفريق ازدحامًا يوميًا قرب مدخل واحد. الخطوة التعليمية هي تسجيل وقت الازدحام ومدته ومن يتعذر عليه المرور، ثم مقارنة الملاحظات بعد تعديل بيئي يشرف عليه المسؤول. المهم قياس أثر الفرق لا الاكتفاء بوصف التعديل.",
   "Separate a resource measure, such as shade availability, from an animal-based observation, such as shade use and behavior in hot conditions. A management measure, such as a scheduled water-system check, describes a process rather than the outcome.",
   "In a practice case, a team sees daily crowding at one entrance. Record when it happens, how long it lasts and which animals cannot pass. Compare the observations after a supervisor-led environmental change; the goal is to observe the effect, not just note the change."
  ],
  "practice": [
   "ما نوع مؤشر «عدد الحيوانات التي لم تستطع الوصول إلى المأوى»؟",
   "What kind of measure is “the number of animals that could not reach the shelter”?"
  ],
  "answer": [
   "مؤشر مبني على ما حدث للحيوانات؛ عدد المآوي أو مساحتها مؤشر موارد منفصل.",
   "An animal-based observation of what happened; the number or size of shelters is a separate resource measure."
  ],
  "source": "https://www.woah.org/en/what-we-do/animal-health-and-welfare/animal-welfare/",
  "kind": "nabd-short-lesson-v1"
 }
]
$lessons$::jsonb),
 ('vet-comparative-digestion','veterinary','VET-F02','التشريح الوظيفي المقارن للجهاز الهضمي','Comparative Functional Anatomy of Digestion','قارن مسار الغذاء وموضع التخمّر في البقر والخيل، واربط البنية بالوظيفة.','Compare the path of food and the site of fermentation in cattle and horses.',$lessons$
[
 "خريطة المسار الهضمي",
 "البقر: الكرش وما بعده",
 "الخيل: الأعور والقولون في المقارنة",
 {
  "title": [
   "خريطة المسار الهضمي",
   "A map of the digestive tract"
  ],
  "body": [
   "تتبّع الغذاء من الفم عبر المريء إلى المعدة، ثم الأمعاء الدقيقة والغليظة. الغرض من الخريطة تحديد ترتيب المقصورات ووظائفها، لا افتراض تطابق أشكالها في الأنواع. الأعضاء الملحقة، مثل البنكرياس، ترسل إفرازات إلى القناة ولا يمر الغذاء داخلها.",
   "وجود تخمّر ميكروبي يساعد بعض الحيوانات العاشبة على الاستفادة من المواد الليفية، لكن موضعه الرئيس مختلف بين الأنواع. عند دراسة رسم، عيّن أولًا المعدة والأمعاء الدقيقة والأعور، ثم اسأل أين يجري التخمّر الرئيس بالنسبة إلى الأمعاء الدقيقة.",
   "Trace food from the mouth via the esophagus to the stomach, then the small and large intestines. The map helps identify sequence and function without assuming identical anatomy across species. Accessory organs such as the pancreas send secretions into the tract; food does not pass through them.",
   "Microbial fermentation helps some herbivores use fibrous material, but its main location varies. Locate the stomach, small intestine and cecum on a diagram, then ask where the main fermentation site lies relative to the small intestine."
  ],
  "practice": [
   "أيّهما يمر عبره الغذاء مباشرة: المريء أم البنكرياس؟",
   "Which does food pass through directly: the esophagus or pancreas?"
  ],
  "answer": [
   "المريء. يرسل البنكرياس إفرازاته إلى القناة الهضمية ولا يمر الغذاء في داخله.",
   "The esophagus. Pancreatic secretions enter the tract, but food does not pass through the pancreas."
  ],
  "source": "https://open.lib.umn.edu/vetphysioapplied/chapter/overview/",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "البقر: الكرش وما بعده",
   "Cattle: the rumen and beyond"
  ],
  "body": [
   "معدة البقر تتكون من أربع حجرات: الكرش (Rumen)، والشبكية (Reticulum)، والورقية (Omasum)، والأنفحة (Abomasum). الكرش والشبكية يعملان معًا في الخلط والاحتفاظ بالمحتوى والتخمّر. يعاد مضغ جزء من المحتوى أثناء الاجترار، ثم ينتقل المحتوى نحو الورقية والأنفحة.",
   "الأنفحة هي المعدة الغدّية التي يحدث فيها الهضم الحمضي والإنزيمي. بما أن التخمّر الرئيس يحدث قبل الأمعاء الدقيقة، توصف الأبقار بأنها من مخمّرات المعي الأمامي. استخدم التسلسل لفهم الوظيفة، لا لاستنتاج حمية أو علاج من المثال.",
   "The bovine stomach has four compartments: rumen, reticulum, omasum and abomasum. The rumen and reticulum work closely in mixing, retention and fermentation. Some contents are re-chewed during rumination; digesta proceeds toward the omasum and abomasum.",
   "The abomasum is the glandular stomach, where acid and enzymes act. Because the main fermentation site precedes the small intestine, cattle are foregut fermenters. This comparison concerns function, not feeding or treatment advice."
  ],
  "practice": [
   "أي حجرة هي المعدة الغدّية؟ وأين يقع موضع التخمّر الرئيس بالنسبة إلى الأمعاء الدقيقة؟",
   "Which compartment is glandular, and where is the main fermentation site relative to the small intestine?"
  ],
  "answer": [
   "الأنفحة؛ موضع التخمّر الرئيس قبل الأمعاء الدقيقة، في الكرش والشبكية.",
   "The abomasum; the main fermentation site is upstream of the small intestine, in the rumen and reticulum."
  ],
  "source": "https://pressbooks.umn.edu/largeanimalanatomy/chapter/abdomen-2/",
  "kind": "nabd-short-lesson-v1"
 },
 {
  "title": [
   "الخيل: الأعور والقولون في المقارنة",
   "Horses: cecum and colon in comparison"
  ],
  "body": [
   "للخيل معدة بسيطة، ويجري التخمّر الرئيس بعد الأمعاء الدقيقة، خصوصًا في الأعور والقولون الصاعد. المقارنة المفيدة ليست «أي نوع يهضم؟»، بل «أين تحدث الوظيفة نفسها تقريبًا، وماذا يمر قبلها وبعدها؟».",
   "على ورقة ارسم مسارين مبسطين: البقر: حجرات المعدة ثم الدقيقة؛ الخيل: المعدة ثم الدقيقة ثم الأعور والقولون. ضع دائرة حول موضع التخمّر الرئيس في كل مسار. الرسم نموذج لتثبيت العلاقة المكانية، وليس تمثيلًا للأبعاد أو لكل تفاصيل التشريح.",
   "A horse has a simple stomach, with most fermentation occurring after the small intestine, especially in the cecum and ascending colon. A useful comparison asks where a similar function occurs and what comes before and after it.",
   "Sketch two simplified paths: cattle, stomach compartments then small intestine; horse, stomach then small intestine then cecum and colon. Circle the main fermentation site in each. This sketch captures relative position, not scale or every anatomical detail."
  ],
  "practice": [
   "رسم يضع الأعور موضع التخمّر الرئيس قبل الأمعاء الدقيقة في الحصان. ما التصحيح؟",
   "A diagram places the horse’s cecum, a major fermentation site, before the small intestine. What should change?"
  ],
  "answer": [
   "الأعور جزء من المعي الخلفي ويأتي بعد الأمعاء الدقيقة؛ يشارك معه القولون الصاعد في التخمّر.",
   "The cecum is in the hindgut and lies after the small intestine; the ascending colon also contributes to fermentation."
  ],
  "source": "https://pressbooks.umn.edu/largeanimalanatomy/chapter/abdomen-1/",
  "kind": "nabd-short-lesson-v1"
 }
]
$lessons$::jsonb)
), created as (
 insert into public.courses(slug,code,title_ar,title_en,description_ar,description_en,hours,status,modules,nabd_public_outline)
 select slug,code,title_ar,title_en,description_ar,description_en,0,'active',modules,false from seed
 returning id,slug
)
insert into public.nabd_course_academic_majors(course_id,major_code)
select c.id,s.major from created c join seed s on s.slug=c.slug;
commit;
