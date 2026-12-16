/* Configuration d'un contrôle. Le contenu des questions vient de data/exambank.js (gabarits paramétrés par la seed).
   Pour un nouvel examen : dupliquer ce fichier, changer id, sections et paramètres, l'enregistrer dans window.EXAMS. */
window.EXAMS=window.EXAMS||{};
window.EXAMS['R4.01-tests-v1']={
  id:'R4.01-tests-v1',
  title:'Contrôle Tests logiciels',
  durationMinutes:45,
  warnMinutes:5,
  defaultSeed:'R401-G1-A',
  perStudentSeed:false,
  shuffleQuestions:true,
  showScoreAtEnd:false,
  allowBackNavigation:true,
  scoring:{wrongPenalty:0.25},
  sections:[
    {id:'specification',title:'Spécification et boîte noire',count:5},
    {id:'softwareTests',title:'Tests logiciels',count:7},
    {id:'dataTests',title:'Tests data et décisionnel',count:5}
  ]
};
