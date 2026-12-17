/* Original applied English activities. The A1–C2 labels indicate intended difficulty. */
(function (root, factory) {
  const activities = factory();
  if (typeof module === 'object' && module.exports) module.exports = activities;
  else root.NABD_FIELDWORK = activities;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => [
  {
    id: 'first-class', level: 'A1', time: 6, en: 'Find your classroom', ar: 'اعثر على قاعة الدرس', area: 'Campus · الحرم الجامعي',
    brief: ['First English class: Room 12, second floor. Class begins at 9:30. Bring a notebook.', 'Hello! Room twelve is upstairs. The lift is next to the main door.'],
    tasks: [
      ['What do you need to bring?', ['A notebook', 'A laptop', 'A dictionary'], 0, 'The notice says “Bring a notebook.”', 'الإعلان يطلب إحضار دفتر.'],
      ['Which reply checks the room politely?', ['Open the classroom now.', 'Thank you. Is this the way to Room 12?', 'I am Room 12.'], 1, '“Is this the way to …?” asks for directions; “I am” introduces you.', 'استخدم Is this the way to للسؤال عن الاتجاه.']
    ],
    prompt: ['اترك رسالة قصيرة لزميل: اذكر رقم القاعة ووقت البدء وما يجب إحضاره.', 'Leave a short message for a classmate. Give the room, start time and item to bring.'],
    rubric: [['ذكرت القاعة 12', 'I gave Room 12'], ['ذكرت الساعة 9:30', 'I gave the 9:30 start'], ['ذكرت الدفتر', 'I mentioned a notebook']],
    model: 'Hi! Our class is in Room 12. It starts at nine thirty. Please bring a notebook.'
  },
  {
    id: 'ticket-change', level: 'A2', time: 7, en: 'Change a coach ticket', ar: 'غيّر موعد تذكرة الحافلة', area: 'Travel · السفر',
    brief: ['Your ticket leaves at 14:10. You cannot travel before 16:00. Changes must be requested before departure.', 'We have a seat at four twenty. The change costs three pounds. Would you like me to move your booking?'],
    tasks: [
      ['Which bus can you take?', ['The 14:10 bus', 'The 16:20 bus', 'The 15:20 bus'], 1, 'Four twenty is 16:20 and is after 16:00.', 'الرابعة وعشرون دقيقة تعني 16:20، بعد الرابعة.'],
      ['How do you make sure you understood the fee?', ['It’s free, right?', 'Give me the new ticket.', 'Just to check, is the change three pounds?'], 2, '“Just to check” introduces a polite request for confirmation.', 'Just to check تمهّد لسؤال مهذّب للتأكيد.']
    ],
    prompt: ['اكتب ردًا للموظف تقبل فيه الموعد الجديد وتسأل كيف تدفع فرق السعر.', 'Write a reply accepting the new time and asking how to pay the fee.'],
    rubric: [['قبلت موعد 16:20', 'I accepted the 16:20 bus'], ['سألت عن طريقة الدفع', 'I asked how to pay'], ['استخدمت صيغة مهذبة', 'I used a polite tone']],
    model: 'Yes, please move my booking to the 16:20 coach. How can I pay the three-pound fee? Thank you.'
  },
  {
    id: 'appointment-time', level: 'B1', time: 8, en: 'Clarify a meeting time', ar: 'حلّ تعارضًا في موعد اجتماع', area: 'Study abroad · الدراسة بالخارج',
    brief: ['You proposed 14:00 UTC on Monday. The event invitation shows 16:00 in a location that is UTC+4. Your own clock is UTC+2.', 'Thanks for arranging the call. Our colleague will join too, so please use the time on the invitation unless I confirm a change.'],
    tasks: [
      ['What time does the invitation show on your clock?', ['16:00', '18:00', '14:00'], 2, '16:00 at UTC+4 is 12:00 UTC, which is 14:00 at UTC+2.', '16:00 في UTC+4 تساوي 12:00 UTC، أي 14:00 على ساعتك.'],
      ['Which reply avoids assuming agreement?', ['Could you confirm which time you intended? My proposal was 14:00 UTC, but the invite shows 12:00 UTC.', 'The meeting is definitely at 14:00 UTC.', 'I canceled the meeting because both times are wrong.'], 0, 'Give both times in the same zone and explicitly ask for confirmation.', 'اذكر الوقتين في المنطقة الزمنية نفسها واطلب تأكيدًا.']
    ],
    prompt: ['اكتب رسالة رسمية قصيرة تحافظ على موعد الاثنين وتطلب تأكيد الساعة، دون الادعاء أن الدعوة عُدّلت.', 'Write a short, formal message that keeps Monday and asks for confirmation without implying the invite has changed.'],
    rubric: [['ذكرت الاثنين', 'I kept Monday'], ['ميّزت بين 12:00 و14:00 بتوقيت UTC', 'I distinguished 12:00 and 14:00 UTC'], ['طلبت تأكيدًا دون افتراض', 'I asked, without assuming agreement']],
    model: 'Thank you for the invitation. Could you confirm the time for Monday? I proposed 14:00 UTC, but the current invitation shows 12:00 UTC.'
  },
  {
    id: 'course-access', level: 'B2', time: 9, en: 'Recommend a course format', ar: 'اقترح طريقة عادلة لتقديم المساق', area: 'Academic English · الإنجليزية الأكاديمية',
    brief: ['Option A: live video with immediate feedback. Option B: downloadable text and short audio with feedback the next day. Several students have intermittent internet access.', 'We can run one live session each week, but we cannot require students to disclose why they miss it. The assessed task must be equally accessible.'],
    tasks: [
      ['Which requirement is explicit?', ['Students must explain every absence.', 'Both routes must allow access to the assessed task.', 'Every class must be live.'], 1, '“Equally accessible” applies to the assessed task, not to an obligation to attend live.', 'سهولة الوصول تخص المهمة المقيمة، وليست شرط الحضور المباشر.'],
      ['Which statement recognizes a trade-off?', ['Downloadable material solves every problem.', 'Live video is inherently unfair.', 'Downloadable activities make access easier, although feedback may arrive later.'], 2, '“Although” makes the benefit and the limitation explicit.', 'Although تربط الميزة بقيدها دون مبالغة.']
    ],
    prompt: ['اكتب توصية للجنة: اقترح طريقة تقديم، اذكر مفاضلة، وحدد كيف يسلّم الجميع المهمة نفسها.', 'Write a recommendation to the committee: propose a format, acknowledge a trade-off, and explain how everyone submits the same task.'],
    rubric: [['قدّمت توصية عملية', 'I proposed a workable format'], ['أقررت بقيد واضح', 'I acknowledged one limitation'], ['أوضحت عدالة التقييم', 'I addressed equal access to assessment']],
    model: 'I recommend downloadable lessons with optional live clinics. Written feedback may take longer, but all students could submit the same low-bandwidth task within a shared window without explaining why they missed a clinic.'
  },
  {
    id: 'editor-reply', level: 'C1', time: 10, en: 'Respond to an editor', ar: 'ردّ على ملاحظة محرّر علمي', area: 'Research English · الإنجليزية البحثية',
    brief: ['Draft claim: “The tutorials improved student performance.” The study followed one volunteer cohort and compared scores before and after the tutorials. No comparison group was included.', 'The observed gain may be real, but practice effects and selective follow-up are plausible. Please narrow the conclusion and account for missing follow-up.'],
    tasks: [
      ['Which claim is supported as written?', ['Tutorials caused the improvement in all students.', 'The effect will replicate in every institution.', 'Scores rose among participants with paired assessments.'], 2, 'Paired observations support a descriptive change, not a causal conclusion.', 'القياسات المزدوجة تدعم وصف التغيّر، لا إثبات السببية.'],
      ['Which revision directly addresses selective follow-up?', ['Report how many participants lacked follow-up and describe available baseline differences.', 'Add adjectives about the size of the gain.', 'Remove all mention of the comparison group.'], 0, 'Report the missing denominator and what can be compared; avoid inventing missing outcomes.', 'اذكر عدد من لم يكملوا المتابعة وأي فروق متاحة بدل اختلاق نتائج.']
    ],
    prompt: ['اكتب ردًا من ثلاث جمل للمحرر: أقرّ بالقيد، اقترح عبارة بديلة، واذكر كيف ستتعامل مع البيانات الناقصة.', 'Write a three-sentence response: acknowledge the limitation, propose revised wording, and explain how you will report missing data.'],
    rubric: [['أقررت بحدود التصميم', 'I acknowledged the design limitation'], ['استبدلت السببية بوصف دقيق', 'I replaced causal language with a descriptive claim'], ['أوضحت الإبلاغ عن المتابعة الناقصة', 'I addressed missing follow-up']],
    model: 'We agree that the design cannot establish causation. We propose: “Scores increased among participants with paired assessments.” We will report the number without follow-up and summarize available baseline differences.'
  },
  {
    id: 'policy-brief', level: 'C2', time: 11, en: 'Reframe a contested policy', ar: 'أعد صياغة سياسة محل خلاف', area: 'Policy and mediation · السياسات والوساطة',
    brief: ['A committee describes mandatory live attendance as “the only serious approach to academic engagement.” Its evidence concerns participation among students who were already able to attend.', 'Supporters value immediate dialogue; critics worry that attendance reflects access as well as commitment. Both groups want reliable evidence that students are learning.'],
    tasks: [
      ['What does the wording imply without establishing?', ['That every critic opposes learning.', 'That no alternative can support meaningful engagement.', 'That attendance can sometimes be counted.'], 1, '“The only serious approach” rules out alternatives rhetorically without comparing them.', 'وصفه بأنه النهج الجاد الوحيد يستبعد البدائل لغويًا دون مقارنتها.'],
      ['Which synthesis preserves both perspectives?', ['Keep optional synchronous discussion and test comparable evidence of engagement across formats.', 'Drop all interaction and assume assessment is sufficient.', 'Require attendance because access and commitment are equivalent.'], 0, 'A source of immediate dialogue can remain while evidence of engagement is tested across formats.', 'يمكن الحفاظ على الحوار المباشر مع اختبار أدلة مشاركة متكافئة عبر الصيغ.']
    ],
    prompt: ['اكتب فقرة محايدة تكشف الافتراض، تحفظ مصلحة الطرفين، وتقترح تجربة يمكن للجنة تقييمها.', 'Write a neutral paragraph that exposes the assumption, preserves both concerns, and proposes an evaluable pilot.'],
    rubric: [['كشفت الافتراض دون اتهام', 'I identified the assumption without imputing motives'], ['حفظت قيمة الحوار والعدالة', 'I retained dialogue and access concerns'], ['اقترحت تجربة قابلة للتقييم', 'I offered an evaluable pilot']],
    model: 'The current wording treats live attendance as a proxy for engagement, despite evidence drawn only from students who could attend. A short pilot could retain optional live discussion while offering a parallel asynchronous discussion, then compare completion and quality using a shared rubric.'
  }
]);
