/**
 * Jeu de cartes « La Machine à cris » — thème Animaux.
 * Source : cartes recto-verso (numéro de carte = numéro du son, identique dans les 3 niveaux).
 */

export interface CarteAnimal {
  n:      number;
  animal: string;
  ono:    string;   // onomatopée affichée au verso
  phrase: string;   // « Le chien aboie. »
}

export interface NiveauJeu {
  index:   number;
  nom:     string;
  emoji:   string;
  age:     string;
  nbCartes: number;   // cartes 1..nbCartes
}

export const NIVEAUX: NiveauJeu[] = [
  { index: 1, nom: 'Petite Souris', emoji: '🐭', age: 'dès 2 ans', nbCartes: 12 },
  { index: 2, nom: "P'tit Lapin",   emoji: '🐰', age: 'dès 3 ans', nbCartes: 36 },
  { index: 3, nom: 'Renard Futé',   emoji: '🦊', age: 'dès 4 ans', nbCartes: 72 },
  { index: 4, nom: 'Hibou Savant',  emoji: '🦉', age: 'dès 7 ans', nbCartes: 92 },
];

const c = (n: number, animal: string, ono: string, phrase: string): CarteAnimal => ({ n, animal, ono, phrase });

export const CARTES: CarteAnimal[] = [
  c(1,  'chien',        'Ouaf ! Ouaf !',      'Le chien aboie.'),
  c(2,  'chat',         'Miaou !',            'Le chat miaule.'),
  c(3,  'vache',        'Meuh !',             'La vache meugle.'),
  c(4,  'cochon',       'Groin ! Groin !',    'Le cochon grogne.'),
  c(5,  'cheval',       'Hiiiiii !',          'Le cheval hennit.'),
  c(6,  'âne',          'Hi-han !',           "L'âne brait."),
  c(7,  'mouton',       'Bêêê !',             'Le mouton bêle.'),
  c(8,  'chèvre',       'Mêêê !',             'La chèvre bêle.'),
  c(9,  'coq',          'Cocorico !',         'Le coq chante.'),
  c(10, 'poule',        'Cot cot codet !',    'La poule caquette.'),
  c(11, 'poussin',      'Piou ! Piou !',      'Le poussin piaule.'),
  c(12, 'canard',       'Coin ! Coin !',      'Le canard cancane.'),
  c(13, 'dindon',       'Glou glou glou !',   'Le dindon glougloute.'),
  c(14, 'oie',          'Kaa ! Kaa !',        "L'oie cacarde."),
  c(15, 'souris',       'Couic ! Couic !',    'La souris couine.'),
  c(16, 'oiseau',       'Cui-cui !',          "L'oiseau gazouille."),
  c(17, 'colombe',      'Rou-rou !',          'La colombe roucoule.'),
  c(18, 'hibou',        'Hou ! Hou !',        'Le hibou hulule.'),
  c(19, 'grenouille',   'Croa ! Croa !',      'La grenouille coasse.'),
  c(20, 'abeille',      'Bzzzz !',            "L'abeille bourdonne."),
  c(21, 'grillon',      'Cri-cri !',          'Le grillon grésille.'),
  c(22, 'serpent',      'Sssss !',            'Le serpent siffle.'),
  c(23, 'lion',         'Roaaar !',           'Le lion rugit.'),
  c(24, 'tigre',        'Grrraouh !',         'Le tigre feule.'),
  c(25, 'éléphant',     'Pouêêêt !',          "L'éléphant barrit."),
  c(26, 'singe',        'Hou hou ! Ha ha !',  'Le singe crie.'),
  c(27, 'gorille',      'Boum boum ! Hou !',  'Le gorille crie.'),
  c(28, 'ours',         'Grrrr !',            "L'ours grogne."),
  c(29, 'loup',         'Ahouuuu !',          'Le loup hurle.'),
  c(30, 'renard',       'Ouap ! Waaah !',     'Le renard glapit.'),
  c(31, 'dauphin',      'Hiii ! Clic-clic !', 'Le dauphin siffle.'),
  c(32, 'baleine',      'Ouuuuuh !',          'La baleine chante.'),
  c(33, 'perroquet',    'Coucou ! Bonjour !', 'Le perroquet parle.'),
  c(34, 'manchot',      'Hiii-haaan !',       'Le manchot brait.'),
  c(35, 'crocodile',    'Grrrouuu !',         'Le crocodile vagit.'),
  c(36, 'hippopotame',  'Hon-hon-hon !',      "L'hippopotame grogne."),
  c(37, 'taureau',      'Mmmôôôh !',          'Le taureau beugle.'),
  c(38, 'sanglier',     'Gronf ! Gronf !',    'Le sanglier grommelle.'),
  c(39, 'bélier',       'Mbèèèh !',           'Le bélier blatère.'),
  c(40, 'lapin',        'Pan ! Pan !',        'Le lapin clapit.'),
  c(41, 'cerf',         'Brôôôh !',           'Le cerf brame.'),
  c(42, 'cygne',        'Hhhhsss !',          'Le cygne siffle.'),
  c(43, 'paon',         'Léon ! Léon !',      'Le paon braille.'),
  c(44, 'merle',        'Tiou-tiou-tirlii !', 'Le merle siffle.'),
  c(45, 'aigle',        'Kiaaa !',            "L'aigle glatit."),
  c(46, 'zèbre',        'Kwa-ha ! Kwa-ha !',  'Le zèbre hennit.'),
  c(47, 'chameau',      'Bwouarrr !',         'Le chameau blatère.'),
  c(48, 'dromadaire',   'Blblblbl !',         'Le dromadaire blatère.'),
  c(49, 'rhinocéros',   'Pfffrrr !',          'Le rhinocéros barète.'),
  c(50, 'phoque',       'Ohhh-ouuu !',        'Le phoque bêle.'),
  c(51, 'moustique',    'Zzzziiiii !',        'Le moustique vrombit.'),
  c(52, 'mouche',       'Bzzz ! Bzzz !',      'La mouche bourdonne.'),
  c(53, 'hamster',      'Couic !',            'Le hamster couine.'),
  c(54, 'rat',          'Couiii !',           'Le rat couine.'),
  c(55, 'écureuil',     'Tchik-tchik !',      "L'écureuil couine."),
  c(56, 'hérisson',     'Pff ! Snif-snif !',  'Le hérisson souffle.'),
  c(57, 'chauve-souris', 'Tsik-tsik !',       'La chauve-souris grince.'),
  c(58, 'flamant rose', 'Hounk ! Hounk !',    'Le flamant rose crie.'),
  c(59, 'girafe',       'Mmmmmmm…',           'La girafe fredonne.'),
  c(60, 'bison',        'Bôôôrrr !',          'Le bison beugle.'),
  c(61, 'buffle',       'Mmmôôô !',           'Le buffle mugit.'),
  c(62, 'loutre',       'Iiiik ! Iiiik !',    'La loutre siffle.'),
  c(63, 'castor',       'Plaf ! Hiiin !',     'Le castor siffle.'),
  c(64, 'lama',         'Mmmm-mmm…',          'Le lama fredonne.'),
  c(65, 'koala',        'Grrrôôôhhh !',       'Le koala grogne.'),
  c(66, 'panda',        'Bêê ! Bêê !',        'Le panda bêle.'),
  c(67, 'kangourou',    'Tk-tk-tk !',         'Le kangourou glousse.'),
  c(68, 'ours polaire', 'Hhhuff !',           "L'ours polaire grogne."),
  c(69, 'léopard',      'Hrr-hrr-hrr !',      'Le léopard feule.'),
  c(70, 'élan',         'Ouuuaaah !',         "L'élan brame."),
  c(71, 'raton laveur', 'Krrr-krrr !',        'Le raton laveur ronronne.'),
  c(72, 'orque',        'Iiiik ! Clic-clic !', "L'orque siffle."),
  c(73, 'orang-outan',  'Hou-hou-OUAAAH !',   "L'orang-outan crie."),
  c(74, 'paresseux',    'Aïïïïï !',           'Le paresseux siffle.'),
  c(75, 'blaireau',     'Krrrr !',            'Le blaireau grogne.'),
  c(76, 'mouffette',    'Pfff ! Tap-tap !',   'La mouffette siffle.'),
  c(77, 'crevette-pistolet', 'CLAC !',        'La crevette-pistolet claque.'),
  c(78, 'cafard',       'Hhhhhhh !',          'Le cafard siffle.'),
  c(79, 'gecko',        'To-kay ! To-kay !',  'Le gecko chante.'),
  c(80, 'tyrannosaure', 'Hmmmmmmm…',          'Le tyrannosaure grondait ?'),
  c(81, 'mammouth',     'Pouêêêt !',          'Le mammouth barrissait ?'),
  c(82, 'dodo',         'Rouuu-rouuu ?',      'Le dodo roucoulait ?'),
  c(83, 'homard',       'Brrrrrr !',          'Le homard bourdonne.'),
  c(84, 'crabe',        'Grrr-grrr !',        'Le crabe grogne.'),
  c(85, 'hanneton',     'Vrrrrrom !',         'Le hanneton vrombit.'),
  c(86, 'fourmi',       'Tsiii-tsiii !',      'La fourmi stridule.'),
  c(87, 'papillon',     'Clac ! Clac !',      'Le papillon craque.'),
  c(88, 'chenille',     'Fiiiit !',           'La chenille siffle.'),
  c(89, 'araignée',     'Rrrrrrr…',           "L'araignée ronronne."),
  c(90, 'scorpion',     'Ksss-ksss !',        'Le scorpion stridule.'),
  c(91, 'tortue',       'Hmpf ! Hmpf !',      'La tortue grogne.'),
  c(92, 'poisson',      'Brrrop ! Brrrop !',  'Le poisson grogne.'),
];

/** Nom firmware : card_01…card_92 (le type « card » est déduit du nom, l'index = le numéro). */
export const nomCarte = (n: number): string => `card_${String(n).padStart(2, '0')}`;
export const NOM_INTRO = 'card_intro_01';
export const NOM_BRAVO = 'card_bravo_01';

/** Textes des voix (§2.3 du cahier des charges) — modifiables dans le studio. */
export const TEXTE_INTRO: Record<number, string> = {
  1: "Niveau Petite Souris ! Appuie sur le bouton, écoute bien… et montre l'animal de la ferme qui a crié !",
  2: "Niveau P'tit Lapin ! Appuie sur le bouton, écoute bien le cri, et trouve la carte de l'animal !",
  3: "Niveau Renard Futé ! Appuie sur le bouton, écoute le cri, et sois le plus rapide à trouver l'animal !",
  4: "Niveau Hibou Savant ! Écoute le cri, trouve l'animal, et dis comment s'appelle son cri !",
};
export const TEXTE_BRAVO =
  'Bravo Noah, tu as terminé cette série ! Si tu veux rejouer, retourne la boîte à Nono.';
