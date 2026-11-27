// =====================================================
//  Fiche de votre toutou : modifiez simplement ce fichier
// =====================================================
window.TOUTOU = {
  nom: "Mon Toutou",
  race: "Race à préciser",
  naissance: "2020-05-14",          // format AAAA-MM-JJ
  sexe: "Mâle",                     // ou "Femelle"
  poids: "12 kg",
  couleur: "Fauve",
  puce: "",                         // n° d'identification (laisser vide pour masquer)

  description:
    "Voici mon fidèle compagnon ! Joueur, câlin et toujours partant pour une balade.",

  // Petits traits de caractère affichés sous forme d'étiquettes
  caractere: ["Joueur", "Gourmand", "Câlin", "Curieux"],

  // Ce qu'il aime
  aime: ["Les balades en forêt", "Sa balle rouge", "Les croquettes au poulet", "Dormir au soleil"],

  // Photo principale (placée dans le dossier photos/)
  photoPrincipale: "photos/exemple.svg",

  // Galerie : ajoutez vos photos dans le dossier photos/ puis listez-les ici
  galerie: [
    { fichier: "photos/exemple.svg", legende: "Premier jour à la maison" },
    { fichier: "photos/exemple.svg", legende: "À la plage" },
    { fichier: "photos/exemple.svg", legende: "La sieste" }
  ],

  // Petits moments marquants
  histoire: [
    { date: "2020-05-14", texte: "Naissance" },
    { date: "2020-07-20", texte: "Arrivée à la maison" },
    { date: "2021-06-01", texte: "Première baignade" }
  ]
};
