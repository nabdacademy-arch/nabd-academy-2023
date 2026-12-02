/**
 * NABD KNOWLEDGE ATLAS — first-party curated educational concept map.
 * Images: same manually curated Wikimedia Commons organ media as the anatomy lab.
 * Concept summaries are short, introductory teaching notes, NOT diagnosis.
 * All references are existing NABD Academy source identifiers.
 */
export const SYSTEMS=[
 ["cardio","القلب والدورة الدموية","Cardiovascular","🫀","الدورة الدموية وتوزيع الأكسجين","Circulation and oxygen delivery","heart,blood,lungs,oxygen,hemoglobin,vessels,pressure,arteries,veins,atrium,ventricle,heart-valves,capillaries,red-cells"],
 ["respiratory","الجهاز التنفسي","Respiratory","🫁","الهواء وتبادل الغازات والتنفس","Airflow, gas exchange and breathing","lungs,trachea,alveoli,diaphragm,oxygen,hemoglobin,blood,bronchi,bronchioles,pleura,carbon-dioxide"],
 ["nervous","الجهاز العصبي","Nervous","🧠","الإشارات العصبية والإحساس والتحكم","Signals, sensation and control","brain,neuron,spinal,eye,ear,muscles,nerves,cerebrum,cerebellum,brainstem,synapse,neurotransmitter"],
 ["digestive","الجهاز الهضمي","Digestive","◈","الهضم والامتصاص ووظائف الأعضاء","Digestion, absorption and organ function","digestive,stomach,liver,pancreas,intestine,gallbladder,nutrients,esophagus,small-intestine,large-intestine,villi,bile"],
 ["renal","الجهاز البولي والكلى","Urinary & renal","💧","تنظيم السوائل والترشيح وإنتاج البول","Fluid regulation, filtration and urine","kidney,nephron,urinary,bladder,ureter,blood,electrolytes,glomerulus,renal-tubule,urethra,adh"],
 ["muscular","الجهاز العضلي","Muscular","◆","الانقباض والحركة والتحكم العصبي","Contraction, movement and neural control","muscles,skeletal-muscle,smooth-muscle,sarcomere,neuromuscular-junction,tendons,diaphragm,nerves,calcium"],
 ["skeletal","الجهاز الهيكلي","Skeletal","🦴","العظام والدعامة والمفاصل","Bones, support and joints","skeleton,joints,cartilage,ligaments,osteoblast,osteoclast,bone-marrow,calcium,tendons"],
 ["integumentary","الجهاز اللحافي (الجلد وملحقاته)","Integumentary","▤","الحماية وتنظيم الحرارة والإحساس","Protection, temperature regulation and sensation","skin,epidermis,dermis,sweat-gland,melanocyte,nerves,capillaries"],
 ["senses","الحواس (قسم إضافي)","Special senses","👁","الإبصار والسمع والإحساس","Vision, hearing and sensation","eye,ear,skin,brain,nerves,optic,spinal"],
 ["endocrine","الغدد والهرمونات","Endocrine","✦","التحكم الهرموني والتمثيل الغذائي","Hormones and metabolism","thyroid,pancreas,insulin,pituitary,glucose,liver,metabolism,adrenal,cortisol,glucagon,parathyroid,adh"],
 ["reproductive","الجهاز التناسلي (الذكري والأنثوي)","Male and female reproductive","✿","الأعضاء والهرمونات والتكاثر","Reproductive organs and hormonal control","reproductive,ovary,uterus,fallopian,hormones,pituitary,blood,testis,epididymis,sperm,testosterone,placenta"],
 ["immune","الجهاز اللمفاوي والمناعي","Lymphatic and immune","✺","خلايا المناعة والحواجز الواقية","Immune cells and protective barriers","whitecells,lymph,spleen,skin,blood,lungs,bone-marrow,lymph-node,b-cell,t-cell,antibody"]
].map(([id,ar,en,icon,subtitleAr,subtitleEn,ids])=>({id,ar,en,icon,subtitleAr,subtitleEn,ids:ids.split(",")}));
/* id, Arabic title, English title, Arabic description, English description, media catalog id, category, related ids */
const DATA=[
 ["heart","القلب","Heart","عضو عضلي يدفع الدم إلى الرئتين ثم إلى سائر الجسم.","Muscular pump sending blood through pulmonary and systemic circulation.","heart","anatomy","blood,lungs,vessels,pressure,hemoglobin,arteries,veins"],
 ["blood","الدم","Blood","نسيج سائل ينقل الغازات والمغذيات ومواد الدفاع.","Fluid tissue transporting gases, nutrients and immune components.",null,"physiology","heart,oxygen,hemoglobin,vessels,whitecells"],
 ["lungs","الرئتان","Lungs","موضع تبادل الأكسجين وثاني أكسيد الكربون مع الدم.","Site of oxygen and carbon dioxide exchange with blood.","lung","anatomy","heart,alveoli,oxygen,trachea,diaphragm,blood"],
 ["oxygen","الأكسجين","Oxygen","غاز ضروري لكثير من عمليات إنتاج الطاقة في الخلايا.","Gas needed for many cellular energy-producing reactions.",null,"physiology","lungs,alveoli,hemoglobin,blood,metabolism"],
 ["hemoglobin","الهيموغلوبين","Hemoglobin","بروتين في خلايا الدم الحمراء يرتبط بالأكسجين وينقله.","Protein in red blood cells binding and carrying oxygen.",null,"physiology","blood,oxygen,lungs,heart"],
 ["vessels","الأوعية الدموية","Blood vessels","شبكة شرايين وأوردة وشعيرات تنقل الدم وتتيح التبادل.","Arteries, veins and capillaries move blood and enable exchange.",null,"anatomy","heart,arteries,veins,pressure,blood"],
 ["pressure","ضغط الدم","Blood pressure","قوة يمارسها الدم على جدران الأوعية الدموية.","Force exerted by blood against vessel walls.",null,"physiology","heart,vessels,arteries,kidney,blood"],
 ["arteries","الشرايين","Arteries","أوعية تحمل الدم بعيدًا عن القلب، غالبًا تحت ضغط أعلى.","Vessels carrying blood away from the heart, generally at higher pressure.",null,"anatomy","heart,vessels,pressure,veins"],
 ["veins","الأوردة","Veins","أوعية تعيد الدم نحو القلب وتحتوي كثير منها على صمامات.","Vessels returning blood toward the heart; many contain valves.",null,"anatomy","heart,blood,vessels,arteries"],
 ["trachea","القصبة الهوائية","Trachea","مجرى هوائي يوصل الهواء إلى الشعب داخل الرئتين.","Airway carrying air toward the bronchi and lungs.","lung","anatomy","lungs,alveoli,diaphragm"],
 ["alveoli","الحويصلات الهوائية","Alveoli","أكياس هوائية دقيقة ينتشر عبر جدرانها الأكسجين وثاني أكسيد الكربون.","Tiny air sacs across which oxygen and carbon dioxide diffuse.","lung","physiology","lungs,oxygen,hemoglobin,blood"],
 ["diaphragm","الحجاب الحاجز","Diaphragm","عضلة رئيسية تساهم في تغيير حجم الصدر أثناء التنفس.","Key muscle changing thoracic volume during breathing.","lung","anatomy","lungs,trachea,muscles"],
 ["brain","الدماغ","Brain","مركز معالجة الإشارات العصبية وتنسيق وظائف عديدة.","Integrates nerve signals and coordinates many functions.","brain","anatomy","neuron,spinal,nerves,eye,ear,muscles"],
 ["neuron","الخلية العصبية","Neuron","خلية متخصصة في إرسال الإشارات الكهربائية والكيميائية.","Specialized cell transmitting electrical and chemical signals.","brain","physiology","brain,spinal,nerves,muscles"],
 ["spinal","الحبل الشوكي","Spinal cord","مسار رئيسي لنقل الإشارات بين الدماغ والجسم.","Major signal pathway between brain and body.","brain","anatomy","brain,neuron,nerves,muscles"],
 ["nerves","الأعصاب","Nerves","حزم ألياف تنقل المعلومات الحسية والحركية.","Bundles of fibers carrying sensory and motor information.","brain","anatomy","brain,neuron,spinal,muscles,skin"],
 ["eye","العين","Eye","عضو الإبصار يحول الضوء إلى إشارات عصبية.","Organ of vision converting light into neural signals.","eye","anatomy","brain,optic,nerves"],
 ["optic","العصب البصري","Optic nerve","ينقل الإشارات البصرية من الشبكية إلى الدماغ.","Carries visual information from retina toward the brain.","eye","anatomy","eye,brain,nerves"],
 ["ear","الأذن","Ear","تسهم في السمع والتوازن عبر بنيات الأذن الداخلية.","Supports hearing and balance through inner-ear structures.","ear","anatomy","brain,nerves"],
 ["digestive","الجهاز الهضمي","Digestive tract","منظومة تعالج الطعام وتتيح هضم المغذيات وامتصاصها.","System processing food, digesting and absorbing nutrients.","digestive","anatomy","stomach,intestine,liver,pancreas,gallbladder,nutrients"],
 ["stomach","المعدة","Stomach","عضو يخزن الطعام مؤقتًا ويمزجه بالعصارات الهضمية.","Organ temporarily storing food and mixing it with digestive secretions.","stomach","anatomy","digestive,intestine,pancreas"],
 ["liver","الكبد","Liver","يعالج موادًا ممتصة وينتج الصفراء وله أدوار استقلابية متنوعة.","Processes absorbed substances, produces bile and supports metabolism.","liver","anatomy","digestive,gallbladder,pancreas,nutrients,glucose"],
 ["pancreas","البنكرياس","Pancreas","غدة تفرز إنزيمات هضمية وهرمونات تنظم سكر الدم.","Gland releasing digestive enzymes and glucose-regulating hormones.","pancreas","anatomy","digestive,insulin,glucose,liver,stomach"],
 ["intestine","الأمعاء","Intestines","مكان رئيسي للهضم النهائي وامتصاص كثير من المغذيات.","Major site of final digestion and nutrient absorption.","intestine","anatomy","digestive,stomach,nutrients,liver"],
 ["gallbladder","المرارة","Gallbladder","تخزن الصفراء وتطلقها للمساعدة في هضم الدهون.","Stores and releases bile to aid fat digestion.","gallbladder","anatomy","liver,digestive,intestine"],
 ["nutrients","المغذيات","Nutrients","مواد يستخلصها الجسم من الغذاء لتوفير الطاقة والبناء.","Food-derived substances supplying energy and building materials.",null,"physiology","intestine,digestive,liver,blood,metabolism"],
 ["kidney","الكلى","Kidneys","ترشح البلازما وتضبط السوائل والأملاح وتنتج البول.","Filter plasma, regulate fluid and electrolytes and produce urine.","kidney","anatomy","nephron,urinary,blood,pressure,electrolytes"],
 ["nephron","النفرون","Nephron","الوحدة الوظيفية لترشيح السوائل وتعديل الراشح في الكلية.","Functional kidney unit filtering and modifying fluid.","kidney","physiology","kidney,urinary,electrolytes"],
 ["urinary","الجهاز البولي","Urinary system","منظومة الكليتين والحالبين والمثانة والإحليل.","System of kidneys, ureters, bladder and urethra.","urinary","anatomy","kidney,ureter,bladder,nephron"],
 ["bladder","المثانة","Urinary bladder","عضو عضلي يخزن البول إلى حين التخلص منه.","Muscular organ storing urine until voiding.","urinary","anatomy","kidney,ureter,urinary"],
 ["ureter","الحالب","Ureter","أنبوب ينقل البول من الكلية إلى المثانة.","Tube carrying urine from each kidney to the bladder.","urinary","anatomy","kidney,bladder,urinary"],
 ["electrolytes","الأملاح والشوارد","Electrolytes","أيونات مهمة لتوازن السوائل ونشاط الأعصاب والعضلات.","Ions important for fluid balance and nerve/muscle activity.",null,"physiology","kidney,nephron,muscles,nerves"],
 ["skeleton","الهيكل العظمي","Skeleton","يوفر الدعامة والحماية ويسهم في الحركة مع العضلات.","Provides support, protection and leverage for movement.","skeleton","anatomy","muscles,joints,calcium,bone-marrow"],
 ["muscles","العضلات","Muscles","أنسجة تنقبض لإنتاج الحركة وتثبيت الوضعية.","Contractile tissues producing movement and posture.","muscles","anatomy","skeleton,joints,tendons,nerves,diaphragm"],
 ["joints","المفاصل","Joints","مواضع التقاء العظام التي تسمح بأنماط مختلفة من الحركة.","Bone connections allowing different kinds of movement.","skeleton","anatomy","skeleton,muscles,tendons"],
 ["tendons","الأوتار","Tendons","أنسجة ضامة تربط العضلات بالعظام لنقل قوة الشد.","Connective tissues attaching muscles to bones.","muscles","anatomy","muscles,skeleton,joints"],
 ["calcium","الكالسيوم","Calcium","عنصر مهم للعظام وانقباض العضلات وإشارات الخلايا.","Mineral important for bones, muscle contraction and cell signaling.","skeleton","physiology","skeleton,muscles,electrolytes"],
 ["skin","الجلد","Skin","حاجز يحمي الجسم ويسهم في الإحساس وتنظيم الحرارة.","Barrier protecting the body and aiding sensation/temperature control.","skin","anatomy","nerves,whitecells,lymph"],
 ["thyroid","الغدة الدرقية","Thyroid","غدة تفرز هرمونات تؤثر في معدل الاستقلاب.","Gland secreting hormones that influence metabolic rate.","thyroid","anatomy","pituitary,metabolism,hormones"],
 ["insulin","الإنسولين","Insulin","هرمون بنكرياسي يسهم في خفض سكر الدم بتنظيم دخوله للخلايا.","Pancreatic hormone regulating glucose uptake and blood glucose.",null,"physiology","pancreas,glucose,liver,metabolism"],
 ["pituitary","الغدة النخامية","Pituitary","غدة تفرز هرمونات تنظم غددًا ووظائف متعددة.","Hormone-secreting gland regulating other glands and functions.","thyroid","anatomy","thyroid,hormones,ovary"],
 ["glucose","الغلوكوز","Glucose","سكر رئيسي يُستخدم مصدرًا للطاقة في خلايا عديدة.","Major sugar used as an energy source by many cells.",null,"physiology","pancreas,insulin,liver,metabolism"],
 ["metabolism","التمثيل الغذائي","Metabolism","مجموعة تفاعلات تحول المغذيات إلى طاقة ومكونات خلوية.","Reactions converting nutrients into energy and cell components.",null,"physiology","thyroid,insulin,glucose,oxygen,nutrients"],
 ["reproductive","الجهاز التناسلي الأنثوي","Female reproductive system","أعضاء تشمل الرحم والمبيضين وقناتي فالوب.","Includes uterus, ovaries and uterine tubes.","reproductive","anatomy","ovary,uterus,fallopian,hormones"],
 ["ovary","المبيض","Ovary","عضو ينتج البويضات ويفرز هرمونات تناسلية.","Produces oocytes and secretes reproductive hormones.","reproductive","anatomy","uterus,fallopian,hormones,pituitary"],
 ["uterus","الرحم","Uterus","عضو عضلي يستقبل البويضة المخصبة ويدعم نمو الحمل.","Muscular organ supporting implantation and pregnancy.","reproductive","anatomy","ovary,fallopian,hormones"],
 ["fallopian","قناة فالوب","Uterine tube","أنبوب يصل المبيض بمنطقة الرحم وهو موضع شائع للإخصاب.","Tube connecting ovarian region to uterus; common fertilization site.","reproductive","anatomy","ovary,uterus"],
 ["hormones","الهرمونات","Hormones","رسائل كيميائية تنقل إشارات بين الأعضاء والأنسجة.","Chemical messengers coordinating tissues and organs.",null,"physiology","pituitary,thyroid,ovary,uterus"],
 ["whitecells","خلايا الدم البيضاء","White blood cells","خلايا مناعية متعددة الأدوار في الدفاع والاستجابة.","Immune cells with varied protective and response roles.",null,"physiology","blood,skin,lymph,spleen,bone-marrow"],
 ["lymph","الجهاز اللمفاوي","Lymphatic system","شبكة تعيد السائل الخلالي وتدعم عمل المناعة.","Network returning tissue fluid and supporting immunity.",null,"anatomy","whitecells,spleen,blood,skin"],
 ["spleen","الطحال","Spleen","عضو لمفاوي يرشح الدم ويساهم في الاستجابة المناعية.","Lymphoid organ filtering blood and supporting immune responses.",null,"anatomy","lymph,whitecells,blood"],
 ["bone-marrow","نخاع العظم","Bone marrow","نسيج داخل العظام تنتج فيه خلايا دموية عديدة.","Tissue inside bones where many blood cells are produced.","skeleton","anatomy","skeleton,whitecells,blood"],
 ["atrium","الأذين","Atrium","حجرة قلبية تستقبل الدم القادم إلى القلب.","Heart chamber receiving incoming blood.","heart","anatomy","heart,ventricle,veins,heart-valves"],
 ["ventricle","البطين","Ventricle","حجرة قلبية تدفع الدم إلى الشريان الرئوي أو الأبهر.","Heart chamber pumping blood into the pulmonary artery or aorta.","heart","anatomy","heart,atrium,arteries,heart-valves"],
 ["heart-valves","صمامات القلب","Heart valves","بنى تساعد على جريان الدم في اتجاه واحد داخل القلب.","Structures supporting one-way blood flow through the heart.","heart","anatomy","heart,atrium,ventricle"],
 ["capillaries","الشعيرات الدموية","Capillaries","أوعية دقيقة يجري عبر جدرانها تبادل مواد بين الدم والأنسجة.","Tiny vessels enabling exchange between blood and tissues.",null,"anatomy","vessels,arteries,veins,alveoli,blood"],
 ["red-cells","كريات الدم الحمراء","Red blood cells","خلايا دموية تحمل الهيموغلوبين وتساهم في نقل الأكسجين.","Blood cells containing hemoglobin and carrying oxygen.",null,"physiology","blood,hemoglobin,oxygen,bone-marrow"],
 ["bronchi","الشعب الهوائية","Bronchi","تفرعات من القصبة الهوائية تنقل الهواء داخل الرئتين.","Airways branching from the trachea into the lungs.","lung","anatomy","trachea,lungs,bronchioles"],
 ["bronchioles","القصيبات الهوائية","Bronchioles","مجارٍ هوائية صغيرة تتفرع من الشعب داخل الرئة.","Small airways branching from bronchi within the lungs.","lung","anatomy","bronchi,alveoli,lungs"],
 ["pleura","غشاء الجنب","Pleura","غشاء مصلي ذو وريقتين يحيط بالرئتين ويبطن جدار الصدر من الداخل.","Two-layered serous membrane surrounding lungs and lining the inner chest wall.",null,"anatomy","lungs,diaphragm"],
 ["carbon-dioxide","ثاني أكسيد الكربون","Carbon dioxide","غاز ينتج عن الاستقلاب الخلوي وينقله الدم إلى الرئتين للتخلص منه.","Gas produced by cellular metabolism and transported to the lungs for elimination.",null,"physiology","blood,alveoli,lungs,metabolism"],
 ["cerebrum","المخ","Cerebrum","أكبر أجزاء الدماغ، يشارك في الإدراك والحركة الإرادية ومعالجة الإحساس.","Largest brain region, involved in cognition, voluntary movement and sensory processing.","brain","anatomy","brain,neuron,spinal"],
 ["cerebellum","المخيخ","Cerebellum","جزء من الدماغ يساهم في تنسيق الحركة والتوازن والتعلم الحركي.","Brain region contributing to movement coordination, balance and motor learning.","brain","anatomy","brain,muscles,ear"],
 ["brainstem","جذع الدماغ","Brainstem","يربط مناطق الدماغ بالحبل الشوكي ويشارك في تنظيم وظائف حيوية.","Connects brain regions with the spinal cord and contributes to vital functions.","brain","anatomy","brain,spinal,diaphragm"],
 ["synapse","المشبك العصبي","Synapse","موضع اتصال وظيفي تنتقل عبره الإشارة إلى خلية أخرى.","Functional junction through which a signal reaches another cell.",null,"physiology","neuron,nerves,neurotransmitter"],
 ["neurotransmitter","الناقل العصبي","Neurotransmitter","مادة كيميائية تنقل الإشارة في المشابك الكيميائية.","Chemical messenger carrying signals across chemical synapses.",null,"physiology","synapse,neuron,neuromuscular-junction"],
 ["esophagus","المريء","Esophagus","أنبوب عضلي يدفع الطعام نحو المعدة.","Muscular tube moving food toward the stomach.",null,"anatomy","digestive,stomach,smooth-muscle"],
 ["small-intestine","الأمعاء الدقيقة","Small intestine","الموقع الرئيس لامتصاص معظم المغذيات من الطعام.","Main site of absorption of most dietary nutrients.","intestine","anatomy","intestine,pancreas,nutrients,villi"],
 ["large-intestine","الأمعاء الغليظة","Large intestine","تشارك في امتصاص الماء والشوارد وتكوين البراز.","Contributes to water and electrolyte absorption and feces formation.","intestine","anatomy","intestine,electrolytes,small-intestine"],
 ["villi","الزغابات المعوية","Intestinal villi","بروزات مخاطية تزيد مساحة سطح الامتصاص في الأمعاء الدقيقة.","Mucosal projections increasing absorptive surface in the small intestine.",null,"anatomy","small-intestine,nutrients,capillaries"],
 ["bile","الصفراء","Bile","سائل ينتجه الكبد وتساعد أملاحه على استحلاب الدهون.","Liver-produced fluid whose salts help emulsify fats.",null,"physiology","liver,gallbladder,small-intestine"],
 ["glomerulus","الكبيبة الكلوية","Glomerulus","شبكة شعيرات في النفرون يبدأ عندها ترشيح البلازما.","Capillary network in the nephron where plasma filtration begins.","kidney","anatomy","kidney,nephron,capillaries"],
 ["renal-tubule","النبيب الكلوي","Renal tubule","جزء من النفرون يساهم في إعادة الامتصاص والإفراز وتعديل الراشح.","Nephron segment involved in reabsorption, secretion and filtrate modification.","kidney","anatomy","nephron,glomerulus,electrolytes"],
 ["urethra","الإحليل","Urethra","قناة تنقل البول من المثانة إلى خارج الجسم.","Channel carrying urine from the bladder out of the body.",null,"anatomy","urinary,bladder,smooth-muscle"],
 ["adh","الهرمون المضاد لإدرار البول","Antidiuretic hormone","هرمون يزيد إعادة امتصاص الماء في أجزاء من الجهاز الأنبوبي الكلوي.","Hormone increasing water reabsorption in parts of the renal tubular system.",null,"physiology","pituitary,kidney,renal-tubule"],
 ["cartilage","الغضروف","Cartilage","نسيج ضام مرن نسبيًا يدعم بعض البنى ويغطي أسطح مفصلية.","Relatively flexible connective tissue supporting structures and covering joint surfaces.",null,"anatomy","skeleton,joints,ligaments"],
 ["ligaments","الأربطة","Ligaments","بنى نسيج ضام تربط العظام وتساهم في ثبات المفاصل.","Connective tissue structures linking bones and stabilizing joints.",null,"anatomy","skeleton,joints,cartilage"],
 ["osteoblast","بانية العظم","Osteoblast","خلية تساهم في تكوين المادة العظمية الجديدة.","Cell contributing to formation of new bone matrix.",null,"physiology","skeleton,calcium,osteoclast"],
 ["osteoclast","ناقضة العظم","Osteoclast","خلية متخصصة في ارتشاف النسيج العظمي.","Cell specialized in bone resorption.",null,"physiology","skeleton,calcium,osteoblast"],
 ["skeletal-muscle","العضلة الهيكلية","Skeletal muscle","عضلة مخططة ترتبط غالبًا بالعظام وتساهم في الحركة الإرادية.","Striated muscle commonly attached to bones, supporting voluntary movement.","muscles","anatomy","muscles,skeleton,tendons,sarcomere"],
 ["smooth-muscle","العضلة الملساء","Smooth muscle","عضلة غير مخططة توجد في جدران أعضاء جوفاء وأوعية دموية.","Nonstriated muscle in walls of hollow organs and blood vessels.",null,"anatomy","muscles,vessels,esophagus,bladder"],
 ["sarcomere","القسيم العضلي","Sarcomere","الوحدة الانقباضية المتكررة في الألياف العضلية المخططة.","Repeating contractile unit of striated muscle fibers.",null,"physiology","skeletal-muscle,muscles,calcium"],
 ["neuromuscular-junction","الوصلة العصبية العضلية","Neuromuscular junction","مشبك ينقل الإشارة من العصبون الحركي إلى الليف العضلي الهيكلي.","Synapse transmitting a motor neuron signal to a skeletal muscle fiber.",null,"physiology","neuron,synapse,skeletal-muscle,neurotransmitter"],
 ["epidermis","البشرة","Epidermis","الطبقة الخارجية للجلد وتساهم في تشكيل حاجز واقٍ.","Outer skin layer contributing to a protective barrier.",null,"anatomy","skin,dermis,melanocyte"],
 ["dermis","الأدمة","Dermis","طبقة ضامة تحت البشرة تحتوي أوعية وأعصابًا وبنى ملحقة.","Connective layer beneath the epidermis containing vessels, nerves and appendages.",null,"anatomy","skin,epidermis,sweat-gland,capillaries"],
 ["sweat-gland","الغدة العرقية","Sweat gland","بنية جلدية تفرز العرق الذي يساعد على تنظيم الحرارة.","Skin structure secreting sweat that helps regulate temperature.",null,"anatomy","skin,dermis,metabolism"],
 ["melanocyte","الخلية الميلانينية","Melanocyte","خلية تنتج الميلانين الذي يساهم في تصبغ الجلد.","Cell producing melanin, contributing to skin pigmentation.",null,"physiology","epidermis,skin"],
 ["adrenal","الغدة الكظرية","Adrenal gland","غدة فوق الكلية تنتج هرمونات تشمل الكورتيزول والألدوستيرون.","Gland above the kidney producing hormones including cortisol and aldosterone.",null,"anatomy","kidney,hormones,cortisol,pituitary"],
 ["cortisol","الكورتيزول","Cortisol","هرمون ستيرويدي يشارك في الاستقلاب والاستجابة للإجهاد.","Steroid hormone involved in metabolism and stress responses.",null,"physiology","adrenal,hormones,metabolism"],
 ["glucagon","الغلوكاغون","Glucagon","هرمون بنكرياسي يساعد على رفع غلوكوز الدم، خاصة عبر الكبد.","Pancreatic hormone helping raise blood glucose, particularly via the liver.",null,"physiology","pancreas,liver,glucose,insulin"],
 ["parathyroid","الغدد جارات الدرقية","Parathyroid glands","غدد صغيرة تفرز هرمونًا يساهم في تنظيم كالسيوم الدم.","Small glands secreting hormone involved in blood calcium regulation.",null,"anatomy","thyroid,calcium,skeleton,kidney"],
 ["testis","الخصية","Testis","عضو ينتج الحيوانات المنوية ويُفرز التستوستيرون.","Organ producing sperm and secreting testosterone.",null,"anatomy","epididymis,testosterone,hormones,sperm"],
 ["epididymis","البربخ","Epididymis","قناة ملتفة تنضج فيها الحيوانات المنوية وتُخزن.","Coiled duct where sperm mature and are stored.",null,"anatomy","testis,sperm"],
 ["sperm","الحيوان المنوي","Sperm cell","خلية تناسلية ذكرية تحمل مجموعة أحادية من الصبغيات.","Male reproductive cell carrying a haploid chromosome set.",null,"physiology","testis,epididymis,ovary,fallopian"],
 ["testosterone","التستوستيرون","Testosterone","هرمون أندروجيني يساهم في الوظيفة التناسلية وخصائص جنسية عديدة.","Androgen hormone contributing to reproductive function and sexual characteristics.",null,"physiology","testis,hormones,muscles"],
 ["placenta","المشيمة","Placenta","عضو مؤقت أثناء الحمل يساهم في تبادل المواد بين الدورانين الأمومي والجنيني.","Temporary pregnancy organ supporting exchange between maternal and fetal circulations.",null,"anatomy","uterus,blood,capillaries,hormones"],
 ["lymph-node","العقدة اللمفاوية","Lymph node","بنية ترشح اللمف وتدعم تنشيط الاستجابات المناعية.","Structure filtering lymph and supporting immune response activation.",null,"anatomy","lymph,whitecells,b-cell,t-cell"],
 ["b-cell","الخلية البائية","B cell","خلية لمفاوية يمكن أن تتمايز إلى خلايا منتجة للأجسام المضادة.","Lymphocyte that can differentiate into antibody-producing cells.",null,"physiology","whitecells,lymph-node,antibody,bone-marrow"],
 ["t-cell","الخلية التائية","T cell","خلية لمفاوية تؤدي أدوارًا في المناعة الخلوية وتنظيم الاستجابة.","Lymphocyte involved in cellular immunity and immune regulation.",null,"physiology","whitecells,lymph-node,b-cell"],
 ["antibody","الجسم المضاد","Antibody","بروتين مناعي يرتبط بمستضد محدد ويساهم في الدفاع المناعي.","Immune protein binding a specific antigen and supporting immune defense.",null,"physiology","b-cell,whitecells,lymph-node"]
];
export const TOPICS=DATA.map(([id,ar,en,summaryAr,summaryEn,image,kind,links])=>({
 id,ar,en,summaryAr,summaryEn,image,kind,links:links.split(",")
}));
export const TOPIC_BY_ID=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
export const SYSTEM_BY_ID=Object.fromEntries(SYSTEMS.map(s=>[s.id,s]));
export function connectedIds(id){
 const t=TOPIC_BY_ID[id];if(!t)return [];
 const out=new Set(t.links);
 for(const other of TOPICS){if(other.id!==id&&other.links.includes(id))out.add(other.id);}
 return [...out].filter(k=>TOPIC_BY_ID[k]&&k!==id);
}
export function systemTopics(systemId){return (SYSTEM_BY_ID[systemId]||SYSTEMS[0]).ids.map(k=>TOPIC_BY_ID[k]).filter(Boolean);}
export function visibleRelated(systemId,id,count=6){
 const topics=systemTopics(systemId),near=new Set(connectedIds(id));
 return [...topics.filter(t=>t.id!==id&&near.has(t.id)),...topics.filter(t=>t.id!==id&&!near.has(t.id))].slice(0,count);
}
export function getFeatured(systemId,activeId){const topics=systemTopics(systemId);return topics.find(t=>t.id===activeId)||topics[0];}
