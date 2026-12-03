/* Original draft NABD study notes; not lecturer transcripts. Channel audit is not a verified individual video list. */
(function(root){const data={
  "units": [
    {
      "course": "medical-terminology",
      "id": "word-structure",
      "title": "بنية المصطلح | Word structure",
      "summary": "الجذر (Root) يحمل المعنى الأساسي، والبادئة (Prefix) تعدّله، واللاحقة (Suffix) تحدد حالة أو إجراءً. حرف الربط يسهل النطق ولا يغير المعنى بالضرورة.",
      "questions": [
        {
          "q": "ما الجزء الذي يدل على المعنى الأساسي؟",
          "options": [
            "Root",
            "Prefix",
            "Suffix"
          ],
          "correct": 0
        },
        {
          "q": "ما اللاحقة التي تدل عادة على الالتهاب؟",
          "options": [
            "-ectomy",
            "-itis",
            "-logy"
          ],
          "correct": 1
        }
      ],
      "reference": "https://www.ncbi.nlm.nih.gov/sites/books/NBK607453/",
      "review": "draft"
    },
    {
      "course": "medical-terminology",
      "id": "prefixes",
      "title": "السوابق | Prefixes",
      "summary": "Hyper- تعني زيادة، Hypo- نقصًا، Brady- بطئًا، Tachy- سرعة. تُقرأ البادئة مع الجذر قبل استنتاج المعنى السريري.",
      "questions": [
        {
          "q": "أي بادئة تعني بطئًا؟",
          "options": [
            "Brady-",
            "Tachy-",
            "Hyper-"
          ],
          "correct": 0
        },
        {
          "q": "Hypoglycemia تعني؟",
          "options": [
            "زيادة غلوكوز الدم",
            "انخفاض غلوكوز الدم",
            "التهاب الكبد"
          ],
          "correct": 1
        }
      ],
      "reference": "https://medlineplus.gov/appendixa.html",
      "review": "draft"
    },
    {
      "course": "medical-terminology",
      "id": "suffixes",
      "title": "اللواحق | Suffixes",
      "summary": "-ectomy استئصال، -otomy شق، -ostomy إنشاء فتحة، -algia ألم، -emia حالة متعلقة بالدم. فرّق بين الإجراء والتشخيص.",
      "questions": [
        {
          "q": "الاستئصال الجراحي؟",
          "options": [
            "-ectomy",
            "-otomy",
            "-algia"
          ],
          "correct": 0
        },
        {
          "q": "أي لاحقة تشير إلى الألم؟",
          "options": [
            "-emia",
            "-algia",
            "-ostomy"
          ],
          "correct": 1
        }
      ],
      "reference": "https://medlineplus.gov/appendixa.html",
      "review": "draft"
    },
    {
      "course": "medical-terminology",
      "id": "body-systems",
      "title": "مصطلحات الأجهزة | System terminology",
      "summary": "Cardio يتعلق بالقلب، Pulmo بالرئة، Neuro بالأعصاب، Nephro بالكلية. الجمع بين الجذر واللاحقة يفسر المصطلح: nephritis التهاب الكلية.",
      "questions": [
        {
          "q": "Nephro يرتبط بأي عضو؟",
          "options": [
            "الكلية",
            "القلب",
            "الرئة"
          ],
          "correct": 0
        },
        {
          "q": "Neuritis تعني؟",
          "options": [
            "استئصال الكلية",
            "التهاب العصب",
            "ألم المعدة"
          ],
          "correct": 1
        }
      ],
      "reference": "https://medlineplus.gov/appendixa.html",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "homeostasis",
      "title": "الاتزان الداخلي | Homeostasis",
      "summary": "التغذية الراجعة السلبية (Negative feedback) تقاوم تغير المتغير المنظّم. الغشاء ينظم النقل السلبي والنشط، ويعتمد الانتشار البسيط على تدرج التركيز.",
      "questions": [
        {
          "q": "وظيفة التغذية الراجعة السلبية؟",
          "options": [
            "مقاومة الانحراف",
            "تضخيم كل تغير",
            "إيقاف جميع الهرمونات"
          ],
          "correct": 0
        },
        {
          "q": "النقل النشط الأولي يعتمد على؟",
          "options": [
            "الانتشار وحده",
            "طاقة ATP مباشرة",
            "الضغط الجوي"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/1-5-homeostasis",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "blood",
      "title": "الدم | Blood",
      "summary": "تنقل الكريات الحمراء الأكسجين بواسطة الهيموغلوبين. الألبومين يسهم في الضغط الأونكوتي للبلازما. الصفائح تشارك في الإرقاء الأولي.",
      "questions": [
        {
          "q": "أهم بروتين للضغط الأونكوتي؟",
          "options": [
            "Albumin",
            "Hemoglobin",
            "Collagen"
          ],
          "correct": 0
        },
        {
          "q": "وظيفة الصفائح الأساسية؟",
          "options": [
            "نقل الأكسجين",
            "الإرقاء الأولي",
            "إنتاج البول"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/18-introduction",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "cardiovascular",
      "title": "القلب والأوعية | Cardiovascular",
      "summary": "النتاج القلبي = معدل القلب × حجم الضربة. صمامات القلب توجه الجريان، وتؤثر المقاومة الوعائية على الضغط الشرياني.",
      "questions": [
        {
          "q": "حساب Cardiac output؟",
          "options": [
            "HR × SV",
            "HR ÷ SV",
            "SV − HR"
          ],
          "correct": 0
        },
        {
          "q": "مع ثبات النتاج القلبي والضغط الوريدي المركزي، ما أثر زيادة المقاومة الوعائية الجهازية؟",
          "options": [
            "انخفاضه دائمًا",
            "زيادة الضغط المتوسط",
            "انعدام الجريان"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/20-4-homeostatic-regulation-of-the-vascular-system",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "respiration",
      "title": "التنفس | Respiratory physiology",
      "summary": "التهوية (Ventilation) تحرك الهواء، والانتشار ينقل الغازات عبر الغشاء السنخي الشعيري. معظم ثاني أكسيد الكربون ينقل على هيئة بيكربونات.",
      "questions": [
        {
          "q": "موقع تبادل الغازات؟",
          "options": [
            "الحويصلات",
            "القصبة وحدها",
            "البلعوم"
          ],
          "correct": 0
        },
        {
          "q": "الشكل الرئيس لنقل CO₂؟",
          "options": [
            "O₂",
            "Bicarbonate",
            "Glucose"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/22-4-gas-exchange",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "renal",
      "title": "وظائف الكلية | Renal physiology",
      "summary": "الترشيح الكبيبي يتبعه إعادة الامتصاص والإفراز الأنبوبي. ADH يزيد نفاذية الماء في القنوات الجامعة، والألدوستيرون يعزز إعادة امتصاص الصوديوم في أجزاء من النفرون البعيد.",
      "questions": [
        {
          "q": "أثر ADH؟",
          "options": [
            "زيادة إعادة امتصاص الماء",
            "زيادة فقد الماء دائمًا",
            "إيقاف الترشيح"
          ],
          "correct": 0
        },
        {
          "q": "الترشيح الأولي يحدث في؟",
          "options": [
            "الحالب",
            "الكبيبة",
            "المثانة"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/25-introduction",
      "review": "draft"
    },
    {
      "course": "physiology",
      "id": "endocrine",
      "title": "الغدد الصماء | Endocrine physiology",
      "summary": "الهرمونات رسائل كيميائية ترتبط بمستقبلات. الإنسولين يعزز استخدام وتخزين الغلوكوز، والغلوكاغون يرفع إتاحة الغلوكوز خصوصًا من الكبد.",
      "questions": [
        {
          "q": "أي هرمون يخفض غلوكوز الدم؟",
          "options": [
            "Insulin",
            "Glucagon",
            "Cortisol"
          ],
          "correct": 0
        },
        {
          "q": "الغلوكاغون يعمل أساسًا على؟",
          "options": [
            "إيقاف تحلل الغليكوجين",
            "زيادة إنتاج الغلوكوز الكبدي",
            "إلغاء الاستقلاب"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/17-introduction",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "carbohydrates",
      "title": "الكربوهيدرات | Carbohydrate chemistry",
      "summary": "السكريات الأحادية وحدات بنائية؛ الغلوكوز والغالاكتوز ألدوزان والفركتوز كيتوز. الروابط الغليكوسيدية تربط السكريات، والغليكوجين مخزن غلوكوز متفرع.",
      "questions": [
        {
          "q": "أي سكر كيتوز؟",
          "options": [
            "Fructose",
            "Glucose",
            "Galactose"
          ],
          "correct": 0
        },
        {
          "q": "مخزن الغلوكوز الحيواني؟",
          "options": [
            "Cellulose",
            "Glycogen",
            "Chitin"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/biology-2e/pages/3-chapter-summary",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "lipids",
      "title": "الدهون | Lipid chemistry",
      "summary": "ثلاثي الغليسريد مخزن للطاقة، والفوسفوليبيدات مكونات غشائية أمفيفيلية. الأحماض الدهنية غير المشبعة تحتوي رابطة مزدوجة واحدة أو أكثر.",
      "questions": [
        {
          "q": "مكون أساسي لغشاء الخلية؟",
          "options": [
            "Phospholipids",
            "Glycogen",
            "DNA"
          ],
          "correct": 0
        },
        {
          "q": "غير المشبعة تتميز بـ؟",
          "options": [
            "غياب الكربون",
            "رابطة مزدوجة كربونية",
            "روابط ببتيدية فقط"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/biology-2e/pages/3-chapter-summary",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "proteins",
      "title": "البروتينات | Protein chemistry",
      "summary": "ترتبط الأحماض الأمينية بروابط ببتيدية. البنية الأولية هي التسلسل؛ الثانوية تشمل α-helix وβ-sheet. التمسخ قد يؤدي إلى فقدان الوظيفة دون تحلّل الروابط الببتيدية.",
      "questions": [
        {
          "q": "البنية الأولية؟",
          "options": [
            "تسلسل الأحماض الأمينية",
            "تجمع وحدات فقط",
            "تكوين غشاء دهني"
          ],
          "correct": 0
        },
        {
          "q": "الرابطة بين الأحماض الأمينية؟",
          "options": [
            "Glycosidic bond",
            "Peptide bond",
            "Phosphodiester bond"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/biology-2e/pages/3-chapter-summary",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "enzymes",
      "title": "الإنزيمات | Enzymes",
      "summary": "تخفض الإنزيمات طاقة التنشيط دون تغيير اتزان التفاعل. Km في نموذج Michaelis–Menten هو تركيز الركيزة عند نصف Vmax. التثبيط التنافسي البسيط يرفع Km الظاهري.",
      "questions": [
        {
          "q": "الإنزيم يخفض؟",
          "options": [
            "Activation energy",
            "ΔG الكلية",
            "تركيز جميع المنتجات"
          ],
          "correct": 0
        },
        {
          "q": "Km عند أي سرعة؟",
          "options": [
            "ضعف Vmax",
            "نصف Vmax",
            "صفر دائمًا"
          ],
          "correct": 1
        }
      ],
      "reference": "https://www.ncbi.nlm.nih.gov/books/NBK554481/",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "glycolysis",
      "title": "تحلل الغلوكوز | Glycolysis",
      "summary": "يحدث في السيتوسول، وينتج من الغلوكوز بيروفات وصافي جزيئي ATP وجزيئي NADH. في ظروف معينة يعاد أكسدة NADH بتكوين اللاكتات.",
      "questions": [
        {
          "q": "موقع Glycolysis؟",
          "options": [
            "السيتوسول",
            "النواة",
            "الجهاز الغولجي"
          ],
          "correct": 0
        },
        {
          "q": "صافي ATP لكل غلوكوز؟",
          "options": [
            "10",
            "2",
            "36"
          ],
          "correct": 1
        }
      ],
      "reference": "https://www.ncbi.nlm.nih.gov/books/NBK482303/",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "oxidative-metabolism",
      "title": "الأيض التأكسدي | Oxidative metabolism",
      "summary": "يتحول البيروفات إلى Acetyl-CoA ثم تدخل وحدات الأسيتيل دورة حمض الستريك. سلسلة نقل الإلكترونات تولد تدرجًا بروتونيًا يدعم تصنيع ATP؛ الأكسجين مستقبل الإلكترونات النهائي.",
      "questions": [
        {
          "q": "المستقبل النهائي للإلكترونات؟",
          "options": [
            "Oxygen",
            "Glucose",
            "Lactate"
          ],
          "correct": 0
        },
        {
          "q": "ATP synthase يعتمد على؟",
          "options": [
            "تفكيك DNA",
            "تدرج البروتونات",
            "ارتباط الغليكوجين"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/24-chapter-review",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "lipid-metabolism",
      "title": "أيض الدهون | Lipid metabolism",
      "summary": "β-oxidation تولد Acetyl-CoA وNADH وFADH₂ من الأحماض الدهنية. الأجسام الكيتونية تتكون أساسًا في الكبد في ظروف معينة من انخفاض إتاحة الكربوهيدرات.",
      "questions": [
        {
          "q": "ناتج β-oxidation؟",
          "options": [
            "Acetyl-CoA",
            "Glycogen",
            "Urea فقط"
          ],
          "correct": 0
        },
        {
          "q": "الموقع الرئيس لتكوين الكيتونات؟",
          "options": [
            "الكريات الحمراء",
            "الكبد",
            "الجلد"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/24-chapter-review",
      "review": "draft"
    },
    {
      "course": "biochemistry",
      "id": "amino-acids",
      "title": "أيض الأحماض الأمينية | Amino acid metabolism",
      "summary": "تنقل تفاعلات transamination المجموعة الأمينية. الأمونيا سامة ويحوّل الكبد جزءًا كبيرًا منها إلى يوريا ضمن دورة اليوريا.",
      "questions": [
        {
          "q": "عضو دورة اليوريا الرئيس؟",
          "options": [
            "الكبد",
            "الرئة",
            "العظم"
          ],
          "correct": 0
        },
        {
          "q": "Transamination تعني؟",
          "options": [
            "نقل مجموعة فوسفات فقط",
            "نقل مجموعة أمينية",
            "تحويل كل دهون إلى غلوكوز"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/24-chapter-review",
      "review": "draft"
    },
    {
      "course": "general-anatomy",
      "id": "fertilization",
      "title": "الإخصاب | Fertilization",
      "summary": "بعد الإخصاب تتشكل اللاقحة (Zygote) ثنائية الصيغة الصبغية. الانقسامات المبكرة (Cleavage) تزيد عدد الخلايا دون نمو حجمي كبير في البداية.",
      "questions": [
        {
          "q": "نتيجة الإخصاب؟",
          "options": [
            "Zygote",
            "Gastrula مباشرة",
            "Placenta مكتملة"
          ],
          "correct": 0
        },
        {
          "q": "Cleavage يزيد أساسًا؟",
          "options": [
            "حجم الجنين الكلي مباشرة",
            "عدد الخلايا",
            "عدد الصبغيات في كل خلية"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development",
      "review": "draft"
    },
    {
      "course": "general-anatomy",
      "id": "implantation",
      "title": "الانغراس | Implantation",
      "summary": "تتكون الكيسة الأريمية (Blastocyst) من كتلة خلوية داخلية وأرومة غاذية، ثم يبدأ الانغراس عادة قرب نهاية الأسبوع الأول بعد الإخصاب.",
      "questions": [
        {
          "q": "الكتلة الخلوية الداخلية تساهم في؟",
          "options": [
            "تكوين الجنين",
            "تكوين البول",
            "تكوين كريات الأم"
          ],
          "correct": 0
        },
        {
          "q": "الانغراس الطبيعي في؟",
          "options": [
            "المبيض",
            "بطانة الرحم",
            "عنق المثانة"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development",
      "review": "draft"
    },
    {
      "course": "general-anatomy",
      "id": "gastrulation",
      "title": "تكوّن المعيدة | Gastrulation",
      "summary": "تتشكل الطبقات الجنينية الثلاث: Ectoderm وMesoderm وEndoderm. ينشأ الجهاز العصبي أساسًا من الأديم الظاهر، والعضلات الهيكلية أساسًا من المتوسط.",
      "questions": [
        {
          "q": "الجهاز العصبي من؟",
          "options": [
            "Ectoderm",
            "Endoderm",
            "Mesoderm وحده"
          ],
          "correct": 0
        },
        {
          "q": "العضلات الهيكلية أساسًا من؟",
          "options": [
            "Ectoderm",
            "Mesoderm",
            "Endoderm"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development",
      "review": "draft"
    },
    {
      "course": "general-anatomy",
      "id": "neurulation",
      "title": "تكوّن الأنبوب العصبي والأعضاء | Neurulation",
      "summary": "تتكون الصفيحة العصبية ثم الأنبوب العصبي، الذي يعطي الجهاز العصبي المركزي. الأسابيع 3–8 بعد الإخصاب فترة تكوّن أعضاء مهمة.",
      "questions": [
        {
          "q": "الأنبوب العصبي يعطي؟",
          "options": [
            "الجهاز العصبي المركزي",
            "الكبد وحده",
            "الجلد كله"
          ],
          "correct": 0
        },
        {
          "q": "مرحلة تكوّن الأعضاء الرئيسة؟",
          "options": [
            "اليوم الأول فقط",
            "الأسابيع 3–8 بعد الإخصاب",
            "بعد الولادة فقط"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development",
      "review": "draft"
    },
    {
      "course": "general-anatomy",
      "id": "placenta",
      "title": "المشيمة والدوران الجنيني | Placenta",
      "summary": "تبادل المواد يحدث عبر الحاجز المشيمي دون اختلاط مباشر طبيعي واسع للدمين. الوريد السري يحمل دمًا أكثر أكسجة نحو الجنين، والشريانان السريان يعيدان الدم نحو المشيمة.",
      "questions": [
        {
          "q": "الوريد السري يحمل الدم نحو؟",
          "options": [
            "الجنين",
            "الأم مباشرة",
            "الرئة الأمومية"
          ],
          "correct": 0
        },
        {
          "q": "عدد الشرايين السرية المعتاد؟",
          "options": [
            "1",
            "2",
            "4"
          ],
          "correct": 1
        }
      ],
      "reference": "https://openstax.org/books/anatomy-and-physiology-2e/pages/20-6-development-of-blood-vessels-and-fetal-circulation",
      "review": "draft"
    }
  ],
  "audit": [
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 1,
      "title": "Introduction to Metabolism",
      "durationSeconds": 2967,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 2,
      "title": "Digestion",
      "durationSeconds": 1225,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 3,
      "title": "Absorption of CHO",
      "durationSeconds": 1436,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 4,
      "title": "Glycolysis 1",
      "durationSeconds": 3672,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": "6eINAz_diHU",
      "status": "direct-video-matched",
      "evidence": "https://www.youtube.com/watch?v=6eINAz_diHU"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 5,
      "title": "Glycolysis 2",
      "durationSeconds": 2123,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": "2-98FjSqiRE",
      "status": "direct-video-matched",
      "evidence": "https://www.youtube.com/watch?v=2-98FjSqiRE"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 6,
      "title": "Pyruvate metabolism",
      "durationSeconds": 1335,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 7,
      "title": "Krebs cycle",
      "durationSeconds": 2045,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 8,
      "title": "Extra mitochondrial NADH",
      "durationSeconds": 680,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 9,
      "title": "Respiratory chain",
      "durationSeconds": 2009,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 10,
      "title": "PPP",
      "durationSeconds": 1793,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 11,
      "title": "UAP",
      "durationSeconds": 553,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Carbohydrate metabolism",
      "order": 12,
      "title": "Glycogen metabolism",
      "durationSeconds": 1961,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 1,
      "title": "Digestion and absorption",
      "durationSeconds": 1917,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 2,
      "title": "Catabolic pathways",
      "durationSeconds": 1898,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 3,
      "title": "Ammonia and urea cycle",
      "durationSeconds": 1347,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 4,
      "title": "Glycine",
      "durationSeconds": 2348,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 5,
      "title": "Phenylalanine and tyrosine",
      "durationSeconds": 2014,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 6,
      "title": "Tryptophan",
      "durationSeconds": 926,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Protein metabolism",
      "order": 7,
      "title": "Other amino acid metabolism",
      "durationSeconds": 3308,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 1,
      "title": "Digestion",
      "durationSeconds": 1189,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 2,
      "title": "Introduction and lipolysis",
      "durationSeconds": 957,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 3,
      "title": "Fatty acid oxidation",
      "durationSeconds": 2616,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 4,
      "title": "Ketone bodies",
      "durationSeconds": 1214,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 5,
      "title": "Fatty acid synthesis",
      "durationSeconds": 2208,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 6,
      "title": "Cholesterol and eicosanoids",
      "durationSeconds": 1189,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 7,
      "title": "Conjugated lipids",
      "durationSeconds": 1665,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "biochemistry",
      "series": "Lipid metabolism",
      "order": 8,
      "title": "Lipoproteins",
      "durationSeconds": 2255,
      "source": "https://www.youtube.com/channel/UCIg1bjhtgwP51u4fmvQTNgw",
      "videoId": null,
      "status": "channel-metadata-only"
    },
    {
      "course": "general-anatomy",
      "series": "Embryology",
      "order": 1,
      "title": "Introduction to human embryology",
      "durationSeconds": 2324,
      "source": "https://www.youtube.com/channel/UCrDFQehraUQiJfHxIx6LGfg",
      "videoId": null,
      "status": "channel-metadata-only"
    }
  ]
};if(typeof module==="object"&&module.exports)module.exports=data;else root.NABDStudyUnits=Object.freeze(data);})(typeof window!=="undefined"?window:globalThis);
