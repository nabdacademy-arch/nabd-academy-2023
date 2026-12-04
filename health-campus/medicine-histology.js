'use strict';
const form = document.getElementById('quiz-form');
const questions = [...form.querySelectorAll('fieldset[data-key]')];
const result = document.getElementById('result');
form.querySelector('.actions').hidden = false;
function bilingual(target, arabic, english) {
  const other = document.createElement('span');
  other.className = 'en';
  other.lang = 'en';
  other.dir = 'ltr';
  other.textContent = english;
  target.replaceChildren(arabic, other);
  target.hidden = false;
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const missing = questions.find(q => !q.querySelector('input:checked'));
  if (missing) {
    bilingual(result, 'جاوب عن الأسئلة الثلاثة أولًا.', 'Answer all three questions first.');
    missing.querySelector('input').focus();
    return;
  }
  let score = 0;
  for (const q of questions) {
    const correct = q.querySelector('input:checked').value === q.dataset.key;
    score += Number(correct);
    const feedback = q.querySelector('.feedback');
    feedback.dataset.correct = String(correct);
    bilingual(feedback, correct ? 'إجابة صحيحة' : 'راجع التفسير', correct ? 'Correct' : 'Review the explanation');
    q.querySelector('.explain').open = true;
  }
  bilingual(result, `نتيجتك: ${String(score).replace(/[0-3]/g, n => '٠١٢٣'[n])} من ٣`, `Your score: ${score} of 3`);
  result.focus();
});
form.addEventListener('change', event => {
  if (!event.target.matches('input[type=radio]')) return;
  result.hidden = true;
  event.target.closest('fieldset').querySelector('.feedback').hidden = true;
});
form.addEventListener('reset', () => {
  result.hidden = true;
  for (const q of questions) {
    q.querySelector('.feedback').hidden = true;
    q.querySelector('.explain').open = false;
  }
  questions[0].querySelector('input').focus();
});
