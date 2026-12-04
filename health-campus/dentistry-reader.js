'use strict';
const printReader = document.getElementById('d-print');
if (printReader) {
  printReader.hidden = false;
  printReader.addEventListener('click', () => window.print());
}
let closedNotes = [];
window.addEventListener('beforeprint', () => {
  closedNotes = [...document.querySelectorAll('details:not([open])')];
  closedNotes.forEach(note => { note.open = true; });
});
window.addEventListener('afterprint', () => {
  closedNotes.forEach(note => { note.open = false; });
  closedNotes = [];
});
