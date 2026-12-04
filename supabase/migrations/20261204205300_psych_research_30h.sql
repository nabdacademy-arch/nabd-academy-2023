begin;
-- Complete PSY-F01 with 30 hours of planned learning work. The earlier mini-lessons
-- remain recoverable from the original seed migration; no student records are changed.
do $upgrade$
begin
 update public.courses
 set hours=30, description_ar='مساق تأسيسي: ١٠ وحدات قراءة وتحليل وتمارين ومحفظة تطبيقية ببيانات اصطناعية. ٣٠ ساعة دراسة تقديرية.',
   description_en='Foundations: 10 units of reading, analysis, practice and a synthetic-data portfolio. 30 planned study hours.',
   updated_at=now(), modules=$curriculum$
[
 "صياغة سؤال قابل للقياس",
 "العينة والتحيّز وقابلية التعميم",
 "الملاحظة والاستبيان والتجربة",
 "العشوائية والضبط والتصميم",
 "الثبات والصدق والقياس",
 "الارتباط والمتغيرات المربكة",
 "الأخلاقيات وتقليل البيانات",
 "وصف البيانات دون إخفاء التباين",
 "قراءة الورقة والتكرار",
 "مشروع تكاملي: بروتوكول وتقرير تجريبي",
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "صياغة سؤال قابل للقياس",
   "A measurable research question"
  ],
  "body": [
   "المفهوم شيء وطريقة قياسه شيء آخر. عدد الأخطاء في مهمة قراءة يقيس أداءً محددًا في ذلك السياق، وليس كل أشكال الانتباه. التعريف الإجرائي الجيد يحدّد ماذا سيُسجَّل، وبأي وحدة ومتى، ويسمح لملاحظ مستقل بتطبيق القاعدة نفسها.",
   "إذا استعملت مدة الإنجاز بدل الدقّة فقد تتغيّر النتيجة. في هذا المساق تُبنى المحفظة حول دراسة افتراضية لأثر وجود الهاتف على أداء القراءة؛ كل البيانات اصطناعية ولا حاجة إلى مشاركين.",
   "A concept differs from its measure. Errors on a reading task describe a particular performance in context, not every kind of attention. An operational definition specifies what gets recorded, in what unit and when, so an independent observer can apply the same rule.",
   "A measure of speed may produce a different result from one of accuracy. Build the portfolio around a fictional study of phone presence and reading performance. Use synthetic data only; no participant recruitment is needed."
  ],
  "practice": [
   "هل «يفقد تركيزه» متغيّر يمكن لشخصين ترميزه بصورة موحّدة؟",
   "Can two observers consistently code “loses focus” as written?"
  ],
  "answer": [
   "لا؛ نحتاج سلوكًا مرئيًا أو نتيجة قابلة للعدّ وقاعدة تسجيل محددة.",
   "No. Specify an observable behavior or countable outcome and a recording rule."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-1-why-is-research-important",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ عن دور النظرية والفرضية ثم اكتب الفرق بينهما في مثال الهاتف.",
     "Read the theory and hypothesis section. Distinguish them in the phone example."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "حلّل ثلاث صيغ: «الهاتف يشتّت»، «الهاتف على الطاولة يزيد أخطاء النص»، و«الهاتف يخفض كل أنواع الانتباه». اختر ما يمكن اختباره واشرح ما تستبعده.",
     "Compare three claims: “phones distract,” “a phone on the desk increases text errors,” and “phones harm every type of attention.” Identify the testable formulation and justify what you exclude."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "اكتب صفحة بحثية: عينة افتراضية، سؤال، فرضية اتجاهية، تعريفان إجرائيان، وجدول لثلاثة قياسات محتملة. اختر واحدًا وفسّر لماذا هو الأقرب لسؤالك.",
     "Write a one-page brief: a fictional sample, question, directional hypothesis, two operational definitions and a table of three candidate measurements. Justify your selection."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "جرّب تطبيق تعريفك على خمس حالات افتراضية، بينها حالتان ملتبستان، ثم عدّله وأشر إلى سبب التعديل.",
     "Apply your rule to five fictional cases including two edge cases. Revise it and document why."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "العينة والتحيّز وقابلية التعميم",
   "Sampling, bias and generalizability"
  ],
  "body": [
   "إذا كان هدف السؤال جميع طلاب السنة الأولى، فإن دعوة متطوعي نادٍ واحد تصنع إطار اختيار أضيق من المجتمع المقصود. من لا يرى الدعوة غير ممثّل أصلًا، ومن يرى الدعوة ولا يشارك قد يختلف عن المستجيبين. زيادة حجم عينة منحازة لا تعالج هذا وحدها.",
   "افصل اختيار من يدخل الدراسة عن توزيعه داخلها. قد يساعد التوزيع العشوائي على المقارنة بين مجموعتين من المتطوعين، من دون أن يجعل المتطوعين ممثلين لجميع الطلاب.",
   "If the target is all first-year students, one club’s volunteers form a narrower selection frame. Some cannot see the invitation, and nonresponders may differ from responders. Increasing the size of a biased sample alone does not fix its coverage.",
   "Separate recruitment into a study from assignment within it. Random assignment can improve comparisons between groups of volunteers without making those volunteers representative."
  ],
  "practice": [
   "هل ألف متطوع من نادٍ يضمنون تمثيل الجميع؟",
   "Do a thousand volunteers from one club guarantee representation?"
  ],
  "answer": [
   "لا؛ حجم العينة لا يصلح إطار اختيار يستبعد مجموعات كاملة.",
   "No; sample size does not repair a frame that excludes entire groups."
  ],
  "source": "https://openstax.org/books/introductory-statistics-2e/pages/1-2-data-sampling-and-variation-in-data-and-sampling",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ طرق أخذ العينات، ودوّن فرق العشوائية البسيطة والطبقية وعينة الملاءمة.",
     "Read the sampling methods and contrast simple random, stratified and convenience sampling."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "في دفعتين افتراضيتين، إحداهما 60 طالبًا والأخرى 40، قارن دعوة 20 من الدفعة الأولى فقط باختيار 12 و8. اشرح أثر الرفض غير المتوازن.",
     "For fictional classes of 60 and 40, compare inviting 20 only from the first with selecting 12 and 8. Explain the effect of unequal nonresponse."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "صمّم إطار عينة افتراضيًا واكتب ثلاث خطط اختيار، مع حجم العينة وطريقة التعامل مع الغياب وجدول من قد يُستبعد. اختر خطة وبرّرها في 250–350 كلمة.",
     "Design a fictional sampling frame and three sampling plans. Specify sizes, nonresponse handling and who might be excluded. Defend one plan in 250–350 words."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "راجع هل تصف استنتاجاتك المستجيبين أم المجتمع كله. اكتب قيدين محددين ينبغي إدراجهما في التقرير.",
     "Check whether your conclusions describe respondents or the full population. Write two explicit report limitations."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "الملاحظة والاستبيان والتجربة",
   "Observation, surveys and experiments"
  ],
  "body": [
   "الملاحظة المنظمة تصف حدثًا بسياقه؛ الاستبيان يلتقط ما يقرّ به الشخص، لا ما فعله بالضرورة؛ التجربة تغيّر عاملًا وتستخدم مقارنة مناسبة. السؤال عن رأي الطلاب في الهواتف لا يحتاج تجربة، أما أثر وضع الهاتف في مكان محدد على أداء القراءة فيحتاج مقارنة ظروف.",
   "في استبيان، صياغة «هل توافق أن الهواتف الضارة تخرب الدراسة؟» تدفع المجيب إلى نتيجة. افصل مفهومين في سؤالين، ووحّد فترة الاسترجاع، وأتح خيارًا ملائمًا لمن لا ينطبق عليه السؤال.",
   "Structured observation documents events and context; surveys capture reported experience, not necessarily behavior; experiments change a factor and use a comparison. Opinions about phones need no experiment. The effects of phone placement on reading require a comparison between conditions.",
   "Loaded survey wording steers responses. Separate two concepts into two items, standardize the time window and include a suitable option for respondents for whom a question does not apply."
  ],
  "practice": [
   "كيف تصلح سؤالًا يجمع الرضا عن المحاضرة ورضا الطالب عن توقيتها؟",
   "How would you repair a question combining lecture satisfaction and satisfaction with its timing?"
  ],
  "answer": [
   "افصله إلى بندين وحدّد محاضرة أو فترة مرجعية وخيارات متوازنة.",
   "Split it into two items, specify a lecture or time frame, and use balanced options."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ أمثلة الفصل على الاستبيان والملاحظة والتجربة واكتب سؤالًا تلائمه كل طريقة.",
     "Read the survey, observation and experiment examples. Write one question suited to each."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "ضع خطة مصغرة لقياس سلوك تفقد الهاتف بالملاحظة وخطة مماثلة للاستبيان. عيّن أين قد تختلف النتائج ولماذا.",
     "Design mini-plans to measure phone checking through observation and survey. Explain where and why estimates might diverge."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "جهّز ورقتين: دليل ترميز من خمس قواعد مع ست مشاهد اصطناعية، واستبيان من ستة بنود لا يسأل عن بيانات تعريفية. أرفق مبرر كل بند.",
     "Create two sheets: a five-rule coding guide with six synthetic scenes and a six-item survey that collects no identifiers. Explain why each item is needed."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "علّم الانحياز المحتمل في كل بند، واختبر تطبيق قاعدة ترميزك على المشاهد ثم وثّق تعديلين.",
     "Mark potential bias in each item. Apply your coding rule to the scenes and document two revisions."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "العشوائية والضبط والتصميم",
   "Assignment, controls and design"
  ],
  "body": [
   "للمقارنة بين مجموعتين، وحّد زمن المهمة وتعليماتها، ووزّع حالة الهاتف عشوائيًا إن كان التصميم افتراضيًا تجريبيًا. لا تجعل موعد الجلسة مختلفًا كليًا بين الشرطين وإلا صار عاملًا مفسرًا بديلًا. التوزيع العشوائي يحسّن التوازن في المتوسط ولا يضمن تطابق المجموعتين.",
   "إذا قرأ الشخص نصين في شرطين، فقد يتحسن بسبب المران أو يتعب لاحقًا. عادل ترتيب الشروط بين المشاركين في المحاكاة وقدّر ما لا يصلحه اختلاف صعوبة النص.",
   "To compare two groups, standardize instructions and task length and assign phone condition randomly in the simulated experiment. Different session times introduce another explanation. Random assignment improves balance on average but does not guarantee identical groups.",
   "In a within-person comparison, performance may improve from practice or worsen from fatigue. Counterbalance the order in your simulation and consider remaining differences between the reading passages."
  ],
  "practice": [
   "لماذا لا نضع الجميع في الشرط الهادئ أولًا؟",
   "Why not place everyone in the quiet condition first?"
  ],
  "answer": [
   "لأن أثر الشرط سيختلط بأثر ترتيب المهمة أو المران عليها.",
   "Condition effects could be confounded with order or practice."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "راجع المتغيرات والتوزيع العشوائي، ثم فرّق كتابة بين مجموعة مقارنة وضبط إجراءات القياس.",
     "Review assignment and study variables. Distinguish a comparison group from standardizing measurement procedures."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "في جدول 12 معرفًا وهميًا، قارن توزيعًا عشوائيًا بجدول يجعل جلسات الصباح شرطًا والمساء شرطًا آخر. اكتب ثلاثة تفسيرات كانت ستختلط بالنتيجة.",
     "Using 12 fictional IDs, compare a random allocation with assigning one condition in the morning and the other in the evening. Identify three alternative explanations."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "اكتب بروتوكولين من صفحة واحدة لكل منهما، بين المجموعات وداخل الفرد. ارسم سريان كل إجراء وحدد ترتيب الشروط ومتى تُسجل البيانات ومن يرمّزها افتراضيًا.",
     "Write two one-page designs, between groups and within participant. Diagram the steps, order of conditions, measurement timing and fictional coding roles."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "راجع التصميمين كأنك مقيّم؛ اختر واحدًا وسجّل سبب الرفض وأبرز خطر بقي غير مضبوط.",
     "Review both designs as an assessor. Choose one and document the trade-off and largest remaining threat."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "الثبات والصدق والقياس",
   "Reliability, validity and measurement"
  ],
  "body": [
   "قد يسجّل ملاحظان النتيجة نفسها باستمرار لكن الأداة تقيس مفهومًا آخر. مثلًا، عدد مرات النظر بعيدًا قد يتفق عليه الملاحظان، إلا أنه لا يساوي ضعف الفهم بالضرورة. الثبات يتعلق باتساق القياس، والصدق يتعلق بقوة الأدلة على صحة التفسير الذي نريد استخدامه.",
   "عندما يظهر اختلاف بين ملاحظين، راجع الحالات المختلف عليها وتعريف السلوك قبل أن تجمع أي أرقام إضافية. يمكن حساب اتفاق بسيط للتدريب فقط، مع الانتباه إلى أنه لا يصحّح الاتفاق المصادف.",
   "Two observers may consistently agree while measuring a different concept. Looking away can be coded reliably without establishing weak comprehension. Reliability concerns consistency; validity concerns evidence supporting the interpretation you intend to make.",
   "When observers disagree, inspect the discrepant cases and behavior rules before collecting more numbers. Simple agreement is useful for practice but does not adjust for chance agreement."
  ],
  "practice": [
   "تتفق عدّادتان على الأخطاء لكن السؤال عن فهم النص. ماذا ينقص؟",
   "Two counters agree on error counts, but the goal is text comprehension. What is missing?"
  ],
  "answer": [
   "دليل يربط الأخطاء بفهم النص ضمن هذا الاستخدام، وربما أدوات تكميلية لقياس جوانبه الأخرى.",
   "Evidence connecting the errors to comprehension for this use, and possibly complementary measures for other aspects."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ مثال الثبات والصدق وأعده بمثال من مهمة القراءة دون نسخه حرفيًا.",
     "Read the reliability and validity example; explain it in your own words with a reading-task case."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "أمام كتّابَين رمّزا عشر حالات وهمية واتفقا في ثمانٍ، احسب الاتفاق وصمّم مثال اتفاق مرتفع مع قياس غير صالح. افحص الحالات المختلف عليها.",
     "Two coders agree on eight of ten fictional cases. Calculate agreement, construct an example of high agreement with poor validity, and inspect the disagreements."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "اكتب ملف قياس: قائمة المتغيرات ووحداتها، ترميز القيم المفقودة، جدول نتائج ملاحظين لعشر حالات، ومذكّرة تهديدات التفسير والدليل المطلوب لتقويته.",
     "Build a measurement file: variables and units, missing-data codes, ten fictional double-coded cases, and a memo on threats to interpretation and evidence needed."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "طبّق القواعد بعد تعديلها على حالات الحدود واكتب لماذا لا يبرهن ارتفاع الاتفاق على الصدق.",
     "Test revised rules on boundary cases and explain why higher agreement does not establish validity."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "الارتباط والمتغيرات المربكة",
   "Correlation and confounding"
  ],
  "body": [
   "قد يرتبط زمن استخدام الهاتف بالأخطاء، مع أن صعوبة النص أو ضغط الدراسة يفسر جزءًا من العلاقة. كما قد يبدأ الاستخدام بعد صعوبة القراءة، لا قبلها. اكتب أولًا ما تقوله البيانات، ثم البدائل التي ما زالت متوافقة معها.",
   "الرسم النقطي يكشف الشكل والتجمّع والقيم المتطرفة قبل تلخيص العلاقة. قارن الشكل داخل كل سياق وعبر السياقات؛ العلاقة الظاهرة في العينة المجمعة ليست بالضرورة العلاقة داخل كل مجموعة.",
   "Phone use and errors can be associated even if text difficulty or study pressure explains part of the association. Use may also follow reading difficulty. Describe the data first, then name explanations still compatible with them.",
   "A scatterplot shows form, clusters and outliers before a statistic summarizes the association. Compare individual contexts with the pooled result rather than assuming the pooled pattern holds in each group."
  ],
  "practice": [
   "هل تصير العلاقة سببًا إن كانت قوية جدًا؟",
   "Does a very strong association become causal?"
  ],
  "answer": [
   "لا؛ القوة لا تحسم اتجاه العلاقة أو أثر المتغيرات المربكة أو نوع التصميم.",
   "No; strength alone does not resolve direction, confounding or study design."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ جزء الارتباط، ودوّن الفرق بين اتجاه العلاقة وقوّتها ودلالتها السببية.",
     "Read the correlation section. Separate direction, strength and causal meaning."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "ارسم نقاط (1,5)، (2,4)، (3,4)، (4,3)، (5,2) ثم أضف (6,9). صِف أثر النقطة الإضافية ولا تحذفها بلا مسوّغ.",
     "Plot (1,5), (2,4), (3,4), (4,3), (5,2), then add (6,9). Describe how the extra point changes the pattern without deleting it without reason."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "ابنِ جدولين اصطناعيين لـ12 قراءة يبرزان علاقة مجمعة وتباينًا داخل مجموعتي صعوبة. ارسمهما واكتب 300 كلمة عن ثلاثة تفسيرات بديلة وكيف يمكن التمييز بينها.",
     "Build two synthetic tables totaling 12 readings to contrast pooled association and within-difficulty patterns. Plot them and write 300 words on three alternative explanations and ways to distinguish them."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "حوّل عنوانًا سببيًا مضللًا إلى نتيجة تصف العينة والخطأ المحتمل وحدود التصميم.",
     "Rewrite a misleading causal headline to name the sample, potential error and design limits."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "الأخلاقيات وتقليل البيانات",
   "Ethics and data minimization"
  ],
  "body": [
   "الموافقة ليست خانة فقط؛ يحتاج المشارك أن يفهم الغرض والإجراء وطوعية المشاركة حقًا. في مسائل الطلاب انتبه إلى فرق السلطة وإلى احتمال خلط المشاركة بالدرجة. قلّل ما يُجمع إلى الحد اللازم، وأطلع المشرف على أي نشاط حقيقي قبل تنفيذه.",
   "استبدال الاسم بمعرّف لا يعني بالضرورة إخفاء الهوية إذا ظلت هناك قائمة تربطهما أو كانت المجموعة صغيرة. هنا كل الأسماء والقيم اصطناعية؛ لا ترفع معلومات شخصية أو تجند مشاركين.",
   "Consent is not just a checkbox. Participants need to understand purpose and procedure and be able to decline freely. In student settings, consider power differences and possible links to grades. Minimize the data collected and consult a supervisor before any real activity.",
   "Replacing names with IDs does not necessarily anonymize data when a key exists or a group is very small. All work here is synthetic: do not upload personal information or recruit participants."
  ],
  "practice": [
   "هل يكفي حذف الاسم من مجموعة صغيرة؟",
   "Is removing names enough in a small group?"
  ],
  "answer": [
   "ليس حتمًا؛ قد تكشف تركيبة المعلومات هوية الشخص. قلّل التفاصيل ولا تجمع ما لا تحتاجه.",
   "Not necessarily; combinations of details can identify someone. Minimize detail and avoid collecting unnecessary data."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-4-ethics",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ قسم الأخلاقيات ولخّص الفرق بين الموافقة، الطوعية والسرية.",
     "Read the ethics section and distinguish consent, voluntariness and confidentiality."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "راجع سيناريو طلب أرقام الطلاب من أستاذ يقيّمهم. دوّن ثلاث مشكلات واقترح تقليل البيانات وإزالة الضغط، دون تنفيذ أي جمع.",
     "Review a fictional teacher requesting student IDs while grading them. Identify three concerns and propose data minimization and ways to reduce pressure, without collecting anything."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "أعد ملف مراجعة أخلاقية افتراضيًا من صفحة ونصف: جدول «يلزم/لا يلزم»، نص معلومات قصير، قائمة مخاطر وتخفيف، ومسار مراجعة إشرافية قبل أي تطبيق حقيقي.",
     "Prepare a fictional ethics review packet of about a page and a half: keep/drop table, brief information sheet, risk and mitigation list, and a supervisor review step before any real implementation."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "طبّق قائمة تحقق من خمس نقاط وحدد بيانات حذفتها وسبب ذلك.",
     "Apply a five-point checklist. Identify data you removed and explain why."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "وصف البيانات دون إخفاء التباين",
   "Describing data without hiding variability"
  ],
  "body": [
   "المتوسط يجمع القيم ويقسمها على عددها؛ الوسيط يمثل القيمة الوسطى بعد ترتيبها. المتوسط حساس للقيم المتطرفة، لكن اختيار الوسيط لا يلغي الحاجة إلى رؤية البيانات. لا تعامل القيمة المفقودة كصفر ولا تستبعد القيم لأن تأثيرها غير مرغوب.",
   "في مجموعة أخطاء افتراضية 1، 2، 2، 3، 12، المتوسط 4 والوسيط 2. في مجموعة 2، 3، 4، 5، 6، المتوسط 4 والوسيط 4. نفس المتوسط هنا يخفي توزيعين مختلفين.",
   "The mean sums values and divides by their count; the median is the central ordered value. The mean is sensitive to extremes, but choosing a median does not replace inspecting the data. Do not code missing as zero or discard inconvenient points.",
   "In the fictional error set 1, 2, 2, 3, 12, the mean is four and the median two. In 2, 3, 4, 5, 6, the mean and median are both four. The same mean hides different distributions."
  ],
  "practice": [
   "إذا ضاعت استجابة، هل يعني ذلك صفر أخطاء؟",
   "Does a missing response mean zero errors?"
  ],
  "answer": [
   "لا. دوّنها كمفقودة وقدّم عدد القيم المستخدمة؛ الصفر ملاحظة فعلية مختلفة.",
   "No. Mark it missing and report the number used; zero is a different, observed value."
  ],
  "source": "https://openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center-of-the-data",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ أمثلة المتوسط والوسيط واحسب المثالين يدويًا قبل استخدام الآلة.",
     "Read the mean and median examples and compute both examples by hand before using a calculator."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "قارِن مجموعتي الدرس باستخدام الوسيط والمدى ورسم نقاط، ثم وضّح ما يتغيّر عند إدخال قيمة مفقودة خطأً كصفر.",
     "Compare the lesson groups using median, range and a dot plot. Show what changes if a missing value is entered as zero."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "أنشئ ورقة بيانات لـ20 قراءة افتراضية في شرطين. ضع قيمتين مفقودتين وقيمة متطرفة معقولة. أرفق القيم الخام وحسابات المتوسط والوسيط والمدى وعدد المشاهدات ومخططًا ومذكرة تفسيرية.",
     "Create a worksheet for 20 fictional readings in two conditions. Include two missing values and a plausible outlier. Attach raw values, mean, median, range, counts, a graph and a memo."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "أعد حساب صفين يدويًا واكتب ما تعلّمته من مقارنة الشكل بالمتوسط.",
     "Recalculate two results by hand and note what the shape reveals beyond the average."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "قراءة الورقة والتكرار",
   "Reading papers and replication"
  ],
  "body": [
   "ابدأ بالسؤال والتصميم قبل أن تتأثر بعنوان النتيجة. راجع من شملته العينة، وكيف قيس المتغيّر، وما الاحتمالات البديلة. اقرأ أرقامًا وأمثلة من النتائج، ثم قارن ما تستطيع قوله بما ادعاه الكاتب.",
   "التكرار المباشر يحاول الاقتراب من الإجراءات الأصلية؛ والتكرار المفاهيمي يختبر الفكرة بقياس أو سياق جديد. فشل تكرار واحد لا يثبت أن الأصل مختلق؛ قد تختلف الإجراءات أو العينة أو يكون التقدير غير دقيق.",
   "Start with the question and design before accepting the headline. Check who was studied, how variables were measured and which alternatives remain. Compare the authors’ claims with the reported results.",
   "Direct replication tries to preserve core procedures; conceptual replication tests the idea with a different measure or context. A single failed replication does not prove the original was fabricated; precision, methods and samples can differ."
  ],
  "practice": [
   "هل تكفي عبارة «وجد الباحثون أثرًا» للحكم؟",
   "Is “researchers found an effect” enough to judge the claim?"
  ],
  "answer": [
   "لا؛ راجع التصميم والعينة وحجم الأثر والقياس وحدود التعميم قبل أن تكرر الادعاء.",
   "No; inspect design, sample, effect magnitude, measures and generalizability before repeating it."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-3-analyzing-findings",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "اقرأ فقرتي النشر والتكرار. دوّن فرق الدليل الذي يدعم الاستنتاج والادعاء الأوسع عنه.",
     "Read the publishing and replication discussion. Distinguish supporting evidence from a broader claim."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "قارن سيناريو أ: استبيان نادي لطلاب اختاروا المشاركة، بسيناريو ب: مقارنة عشوائية قصيرة في المختبر. عيّن استنتاجًا صالحًا وحدًا لكل منهما.",
     "Compare A, a volunteer club survey, with B, a brief randomized lab comparison. Give one defensible conclusion and one limit for each."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "اكتب نقدًا من 450–550 كلمة لأحد السيناريوهين، وارسم امتدادًا مباشرًا وآخر مفاهيميًا. أرفق جدولًا يطابق كل ادعاء بالدليل الذي يدعمه أو لا يدعمه.",
     "Write a 450–550 word critique of one scenario. Sketch one direct and one conceptual replication. Attach a table matching each claim to evidence that supports or fails to support it."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "راجع الفرق بين عدم وجود الدليل ودليل عدم وجود الأثر. صحّح جملتين من المسودة تعبران عن يقين زائد.",
     "Distinguish absence of evidence from evidence of absence. Revise two sentences that overstate certainty."
    ]
   }
  ]
 },
 {
  "kind": "nabd-guided-lesson-v1",
  "title": [
   "مشروع تكاملي: بروتوكول وتقرير تجريبي",
   "Capstone: a protocol and pilot report"
  ],
  "body": [
   "اجمع محفظتك في بروتوكول لدراسة افتراضية عن الهواتف والقراءة أو سؤال مشابه من اختيارك. وثّق السؤال والمقياس والأخلاقيات والتصميم قبل عرض نتيجة البيانات الاصطناعية. فسّر القيود بدل استخدام النموذج لإثبات فرضية على أناس حقيقيين.",
   "العمل القابل للتكرار يشرح كيف يصل القارئ إلى نفس الحساب من القيم الخام. رتّب ملفاتك إلى بروتوكول، وقاموس بيانات وقيم اصطناعية، ورسم، ومذكرة نتائج قصيرة. لا ترفع بيانات شخصية.",
   "Assemble a study protocol on phones and reading or another comparable fictional question. Document the question, measure, ethics and design before presenting synthetic data results. Report limitations, not claims about real people.",
   "Reproducible work allows a reader to recover your result from the raw values. Organize the portfolio into a protocol, data dictionary and synthetic values, a plot and a short results memo. Do not upload personal information."
  ],
  "practice": [
   "إذا خالفت البيانات الافتراضية فرضيتك، هل تعدّلها لتطابق النتيجة دون ذكر ذلك؟",
   "If your fictional data disagree with the hypothesis, should you edit it silently?"
  ],
  "answer": [
   "لا؛ أبقِ الفرضية الأصلية وسجّل الاستكشاف اللاحق منفصلًا عن التحليل المخطط.",
   "No. Preserve the original hypothesis and distinguish later exploration from the planned analysis."
  ],
  "source": "https://openstax.org/books/psychology-2e/pages/2-summary",
  "work": [
   {
    "label": [
     "قراءة وتدوين",
     "Reading and notes"
    ],
    "minutes": 30,
    "task": [
     "راجع ملخص الفصل وملاحظاتك السابقة وحدّد فجوة واحدة في كل من التصميم والقياس والأخلاقيات والتحليل.",
     "Review the chapter summary and prior notes. Identify one gap each in design, measurement, ethics and analysis."
    ]
   },
   {
    "label": [
     "تحليل حالة",
     "Case analysis"
    ],
    "minutes": 45,
    "task": [
     "راجع جميع مخرجات المحفظة السابقة واربط كل ادعاء بدليل من سجل تحليل البيانات الاصطناعية. نفّذ قراءة نقدية ثانية لطريقة عرض الرسم.",
     "Audit the previous portfolio pieces and link each claim to synthetic analysis evidence. Recheck how the plot is presented."
    ]
   },
   {
    "label": [
     "عمل في المحفظة",
     "Portfolio work"
    ],
    "minutes": 75,
    "task": [
     "أعد نسخة نهائية من 700–900 كلمة باستخدام أعمالك السابقة: سؤال وفرضية وعينة افتراضية وإجراء وقاعدة تحليل، ورسم للبيانات الاصطناعية ونتيجة وحدود ومراجع. أرفق القاموس والقيم الخام.",
     "Revise your existing work into 700–900 words: question, hypothesis, fictional sample, procedure, analysis rule, plot, results, limitations, and references. Attach the dictionary and raw synthetic values."
    ]
   },
   {
    "label": [
     "مراجعة وتعديل",
     "Review and revision"
    ],
    "minutes": 30,
    "task": [
     "قيّم نفسك من 0 إلى 2 على كل بند: وضوح السؤال، جودة القياس، ضبط البدائل، أخلاقيات العمل، تتبع النتيجة. عدّل أضعف بند واذكر ما غيّرته.",
     "Score 0 to 2 each for question clarity, measurement, control of alternatives, ethics and traceability. Revise the weakest area and document the change."
    ]
   }
  ]
 }
]
$curriculum$::jsonb
 where slug='psych-research-foundations' and code='PSY-F01' and hours=0 and status='active';
 if not found then raise exception 'PSY-F01 seed version missing'; end if;
end
$upgrade$;
-- Keep the remaining short versions as drafts if no learner is enrolled.
-- Preserve any pre-existing enrollment and its course's availability.
update public.courses c set status='draft',updated_at=now()
 where (c.slug,c.code) in (('psych-learning-memory','PSY-F02'),('vet-animal-welfare','VET-F01'),('vet-comparative-digestion','VET-F02'))
   and c.hours=0 and c.status='active' and not exists(select 1 from public.enrollments e where e.course_id=c.id);
commit;
