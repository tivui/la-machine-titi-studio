# La Machine à cris — correspondance cartes ↔ sons

Le **numéro de la carte = le numéro du son** = le nom de la chorégraphie dans l'éditeur.
Il est identique dans les 4 niveaux (niveaux emboîtés) : `card_01` est le chien partout.

## Règle de nommage (à ne jamais changer)

- Format exact : `card_NN` avec **2 chiffres** (`card_01`, `card_09`, `card_36`). Ne pas renommer dans l'éditeur.
- Le firmware déduit le type (`card`) du nom et l'index du **rang dans l'ordre alphabétique** : un nom mal formé décale tous les sons suivants.
- Voix : `card_intro_01` (annonce du niveau) et `card_bravo_01` (fin de série).
- MP3 **mono 44,1 kHz**.

## Niveaux

| Niveau | Thème dans l'éditeur | Cartes |
|---|---|---|
| 1 | 🐭 Animaux · Petite Souris (dès 2 ans) | `card_01` → `card_12` (12) |
| 2 | 🐰 Animaux · P'tit Lapin (dès 3 ans) | `card_01` → `card_36` (36) |
| 3 | 🦊 Animaux · Renard Futé (dès 4 ans) | `card_01` → `card_72` (72) |
| 4 | 🦉 Animaux · Hibou Savant (dès 7 ans) | `card_01` → `card_92` (92) |

## Voix

| Nom | Texte à enregistrer |
|---|---|
| `card_intro_01` (niveau 1) | Niveau Petite Souris ! Appuie sur le bouton, écoute bien… et montre l'animal de la ferme qui a crié ! |
| `card_intro_01` (niveau 2) | Niveau P'tit Lapin ! Appuie sur le bouton, écoute bien le cri, et trouve la carte de l'animal ! |
| `card_intro_01` (niveau 3) | Niveau Renard Futé ! Appuie sur le bouton, écoute le cri, et sois le plus rapide à trouver l'animal ! |
| `card_intro_01` (niveau 4) | Niveau Hibou Savant ! Écoute le cri, trouve l'animal, et dis comment s'appelle son cri ! |
| `card_bravo_01` (tous niveaux) | Bravo Noah, tu as terminé cette série ! Si tu veux rejouer, retourne la boîte à Nono. |

## Les 92 cartes

| N° | Chorégraphie | Animal | Son à fournir | Phrase | Niveau d'apparition | Recherche Internet (EN) |
|---|---|---|---|---|---|---|
| 01 | `card_01` | chien | Ouaf ! Ouaf ! | Le chien aboie. | 1 · 🐭 Petite Souris | `dog barking sound effect` |
| 02 | `card_02` | chat | Miaou ! | Le chat miaule. | 1 · 🐭 Petite Souris | `cat meowing sound effect` |
| 03 | `card_03` | vache | Meuh ! | La vache meugle. | 1 · 🐭 Petite Souris | `cow mooing sound effect` |
| 04 | `card_04` | cochon | Groin ! Groin ! | Le cochon grogne. | 1 · 🐭 Petite Souris | `pig oinking grunting sound effect` |
| 05 | `card_05` | cheval | Hiiiiii ! | Le cheval hennit. | 1 · 🐭 Petite Souris | `horse neighing whinny sound effect` |
| 06 | `card_06` | âne | Hi-han ! | L'âne brait. | 1 · 🐭 Petite Souris | `donkey braying hee-haw sound effect` |
| 07 | `card_07` | mouton | Bêêê ! | Le mouton bêle. | 1 · 🐭 Petite Souris | `sheep baaing bleating sound effect` |
| 08 | `card_08` | chèvre | Mêêê ! | La chèvre bêle. | 1 · 🐭 Petite Souris | `goat bleating sound effect` |
| 09 | `card_09` | coq | Cocorico ! | Le coq chante. | 1 · 🐭 Petite Souris | `rooster crowing sound effect` |
| 10 | `card_10` | poule | Cot cot codet ! | La poule caquette. | 1 · 🐭 Petite Souris | `hen chicken clucking sound effect` |
| 11 | `card_11` | poussin | Piou ! Piou ! | Le poussin piaule. | 1 · 🐭 Petite Souris | `baby chick peeping sound effect` |
| 12 | `card_12` | canard | Coin ! Coin ! | Le canard cancane. | 1 · 🐭 Petite Souris | `duck quacking sound effect` |
| 13 | `card_13` | dindon | Glou glou glou ! | Le dindon glougloute. | 2 · 🐰 P'tit Lapin | `turkey gobbling sound effect` |
| 14 | `card_14` | oie | Kaa ! Kaa ! | L'oie cacarde. | 2 · 🐰 P'tit Lapin | `goose honking sound effect` |
| 15 | `card_15` | souris | Couic ! Couic ! | La souris couine. | 2 · 🐰 P'tit Lapin | `mouse squeaking sound effect` |
| 16 | `card_16` | oiseau | Cui-cui ! | L'oiseau gazouille. | 2 · 🐰 P'tit Lapin | `small bird chirping tweeting sound effect` |
| 17 | `card_17` | colombe | Rou-rou ! | La colombe roucoule. | 2 · 🐰 P'tit Lapin | `dove cooing sound effect` |
| 18 | `card_18` | hibou | Hou ! Hou ! | Le hibou hulule. | 2 · 🐰 P'tit Lapin | `owl hooting sound effect` |
| 19 | `card_19` | grenouille | Croa ! Croa ! | La grenouille coasse. | 2 · 🐰 P'tit Lapin | `frog croaking ribbit sound effect` |
| 20 | `card_20` | abeille | Bzzzz ! | L'abeille bourdonne. | 2 · 🐰 P'tit Lapin | `bee buzzing sound effect` |
| 21 | `card_21` | grillon | Cri-cri ! | Le grillon grésille. | 2 · 🐰 P'tit Lapin | `cricket chirping sound effect` |
| 22 | `card_22` | serpent | Sssss ! | Le serpent siffle. | 2 · 🐰 P'tit Lapin | `snake hissing sound effect` |
| 23 | `card_23` | lion | Roaaar ! | Le lion rugit. | 2 · 🐰 P'tit Lapin | `lion roaring sound effect` |
| 24 | `card_24` | tigre | Grrraouh ! | Le tigre feule. | 2 · 🐰 P'tit Lapin | `tiger growling roaring sound effect` |
| 25 | `card_25` | éléphant | Pouêêêt ! | L'éléphant barrit. | 2 · 🐰 P'tit Lapin | `elephant trumpeting sound effect` |
| 26 | `card_26` | singe | Hou hou ! Ha ha ! | Le singe crie. | 2 · 🐰 P'tit Lapin | `monkey chimpanzee calls sound effect` |
| 27 | `card_27` | gorille | Boum boum ! Hou ! | Le gorille crie. | 2 · 🐰 P'tit Lapin | `gorilla chest beating grunting sound effect` |
| 28 | `card_28` | ours | Grrrr ! | L'ours grogne. | 2 · 🐰 P'tit Lapin | `bear growling sound effect` |
| 29 | `card_29` | loup | Ahouuuu ! | Le loup hurle. | 2 · 🐰 P'tit Lapin | `wolf howling sound effect` |
| 30 | `card_30` | renard | Ouap ! Waaah ! | Le renard glapit. | 2 · 🐰 P'tit Lapin | `red fox scream barking sound effect` |
| 31 | `card_31` | dauphin | Hiii ! Clic-clic ! | Le dauphin siffle. | 2 · 🐰 P'tit Lapin | `dolphin whistle clicks sound effect` |
| 32 | `card_32` | baleine | Ouuuuuh ! | La baleine chante. | 2 · 🐰 P'tit Lapin | `humpback whale song sound effect` |
| 33 | `card_33` | perroquet | Coucou ! Bonjour ! | Le perroquet parle. | 2 · 🐰 P'tit Lapin | `parrot talking hello sound effect` |
| 34 | `card_34` | manchot | Hiii-haaan ! | Le manchot brait. | 2 · 🐰 P'tit Lapin | `penguin braying call sound effect` |
| 35 | `card_35` | crocodile | Grrrouuu ! | Le crocodile vagit. | 2 · 🐰 P'tit Lapin | `crocodile alligator growl bellow sound effect` |
| 36 | `card_36` | hippopotame | Hon-hon-hon ! | L'hippopotame grogne. | 2 · 🐰 P'tit Lapin | `hippopotamus grunting honking sound effect` |
| 37 | `card_37` | taureau | Mmmôôôh ! | Le taureau beugle. | 3 · 🦊 Renard Futé | `bull bellowing sound effect` |
| 38 | `card_38` | sanglier | Gronf ! Gronf ! | Le sanglier grommelle. | 3 · 🦊 Renard Futé | `wild boar grunting sound effect` |
| 39 | `card_39` | bélier | Mbèèèh ! | Le bélier blatère. | 3 · 🦊 Renard Futé | `ram sheep bleating sound effect` |
| 40 | `card_40` | lapin | Pan ! Pan ! | Le lapin clapit. | 3 · 🦊 Renard Futé | `rabbit thumping squeaking sound effect` |
| 41 | `card_41` | cerf | Brôôôh ! | Le cerf brame. | 3 · 🦊 Renard Futé | `red deer stag roaring rut sound effect` |
| 42 | `card_42` | cygne | Hhhhsss ! | Le cygne siffle. | 3 · 🦊 Renard Futé | `mute swan hissing sound effect` |
| 43 | `card_43` | paon | Léon ! Léon ! | Le paon braille. | 3 · 🦊 Renard Futé | `peacock call scream sound effect` |
| 44 | `card_44` | merle | Tiou-tiou-tirlii ! | Le merle siffle. | 3 · 🦊 Renard Futé | `blackbird singing sound effect` |
| 45 | `card_45` | aigle | Kiaaa ! | L'aigle glatit. | 3 · 🦊 Renard Futé | `eagle screech cry sound effect` |
| 46 | `card_46` | zèbre | Kwa-ha ! Kwa-ha ! | Le zèbre hennit. | 3 · 🦊 Renard Futé | `zebra barking call sound effect` |
| 47 | `card_47` | chameau | Bwouarrr ! | Le chameau blatère. | 3 · 🦊 Renard Futé | `camel groaning grunting sound effect` |
| 48 | `card_48` | dromadaire | Blblblbl ! | Le dromadaire blatère. | 3 · 🦊 Renard Futé | `dromedary camel gurgling sound effect` |
| 49 | `card_49` | rhinocéros | Pfffrrr ! | Le rhinocéros barète. | 3 · 🦊 Renard Futé | `rhinoceros snorting sound effect` |
| 50 | `card_50` | phoque | Ohhh-ouuu ! | Le phoque bêle. | 3 · 🦊 Renard Futé | `seal barking sound effect` |
| 51 | `card_51` | moustique | Zzzziiiii ! | Le moustique vrombit. | 3 · 🦊 Renard Futé | `mosquito buzzing whine sound effect` |
| 52 | `card_52` | mouche | Bzzz ! Bzzz ! | La mouche bourdonne. | 3 · 🦊 Renard Futé | `fly buzzing sound effect` |
| 53 | `card_53` | hamster | Couic ! | Le hamster couine. | 3 · 🦊 Renard Futé | `hamster squeaking sound effect` |
| 54 | `card_54` | rat | Couiii ! | Le rat couine. | 3 · 🦊 Renard Futé | `rat squeaking sound effect` |
| 55 | `card_55` | écureuil | Tchik-tchik ! | L'écureuil couine. | 3 · 🦊 Renard Futé | `squirrel chattering sound effect` |
| 56 | `card_56` | hérisson | Pff ! Snif-snif ! | Le hérisson souffle. | 3 · 🦊 Renard Futé | `hedgehog huffing snuffling sound effect` |
| 57 | `card_57` | chauve-souris | Tsik-tsik ! | La chauve-souris grince. | 3 · 🦊 Renard Futé | `bat squeaking chirping sound effect` |
| 58 | `card_58` | flamant rose | Hounk ! Hounk ! | Le flamant rose crie. | 3 · 🦊 Renard Futé | `flamingo honking calls sound effect` |
| 59 | `card_59` | girafe | Mmmmmmm… | La girafe fredonne. | 3 · 🦊 Renard Futé | `giraffe humming at night sound effect` |
| 60 | `card_60` | bison | Bôôôrrr ! | Le bison beugle. | 3 · 🦊 Renard Futé | `bison bellowing grunting sound effect` |
| 61 | `card_61` | buffle | Mmmôôô ! | Le buffle mugit. | 3 · 🦊 Renard Futé | `water buffalo mooing sound effect` |
| 62 | `card_62` | loutre | Iiiik ! Iiiik ! | La loutre siffle. | 3 · 🦊 Renard Futé | `otter squeaking whistling sound effect` |
| 63 | `card_63` | castor | Plaf ! Hiiin ! | Le castor siffle. | 3 · 🦊 Renard Futé | `beaver tail slap whining sound effect` |
| 64 | `card_64` | lama | Mmmm-mmm… | Le lama fredonne. | 3 · 🦊 Renard Futé | `llama humming sound effect` |
| 65 | `card_65` | koala | Grrrôôôhhh ! | Le koala grogne. | 3 · 🦊 Renard Futé | `koala bellowing grunting sound effect` |
| 66 | `card_66` | panda | Bêê ! Bêê ! | Le panda bêle. | 3 · 🦊 Renard Futé | `giant panda bleating sound effect` |
| 67 | `card_67` | kangourou | Tk-tk-tk ! | Le kangourou glousse. | 3 · 🦊 Renard Futé | `kangaroo clucking grunting sound effect` |
| 68 | `card_68` | ours polaire | Hhhuff ! | L'ours polaire grogne. | 3 · 🦊 Renard Futé | `polar bear huffing growling sound effect` |
| 69 | `card_69` | léopard | Hrr-hrr-hrr ! | Le léopard feule. | 3 · 🦊 Renard Futé | `leopard sawing call growl sound effect` |
| 70 | `card_70` | élan | Ouuuaaah ! | L'élan brame. | 3 · 🦊 Renard Futé | `moose call bellow sound effect` |
| 71 | `card_71` | raton laveur | Krrr-krrr ! | Le raton laveur ronronne. | 3 · 🦊 Renard Futé | `raccoon purring chittering sound effect` |
| 72 | `card_72` | orque | Iiiik ! Clic-clic ! | L'orque siffle. | 3 · 🦊 Renard Futé | `orca killer whale whistles clicks sound effect` |
| 73 | `card_73` | orang-outan | Hou-hou-OUAAAH ! | L'orang-outan crie. | 4 · 🦉 Hibou Savant | `orangutan long call sound effect` |
| 74 | `card_74` | paresseux | Aïïïïï ! | Le paresseux siffle. | 4 · 🦉 Hibou Savant | `sloth squeal call sound effect` |
| 75 | `card_75` | blaireau | Krrrr ! | Le blaireau grogne. | 4 · 🦉 Hibou Savant | `badger growling snarling sound effect` |
| 76 | `card_76` | mouffette | Pfff ! Tap-tap ! | La mouffette siffle. | 4 · 🦉 Hibou Savant | `skunk hissing stomping sound effect` |
| 77 | `card_77` | crevette-pistolet | CLAC ! | La crevette-pistolet claque. | 4 · 🦉 Hibou Savant | `pistol shrimp snap sound effect` |
| 78 | `card_78` | cafard | Hhhhhhh ! | Le cafard siffle. | 4 · 🦉 Hibou Savant | `hissing cockroach sound effect` |
| 79 | `card_79` | gecko | To-kay ! To-kay ! | Le gecko chante. | 4 · 🦉 Hibou Savant | `tokay gecko call sound effect` |
| 80 | `card_80` | tyrannosaure | Hmmmmmmm… | Le tyrannosaure grondait ? | 4 · 🦉 Hibou Savant | `t-rex dinosaur roar sound effect` |
| 81 | `card_81` | mammouth | Pouêêêt ! | Le mammouth barrissait ? | 4 · 🦉 Hibou Savant | `mammoth trumpeting roar sound effect` |
| 82 | `card_82` | dodo | Rouuu-rouuu ? | Le dodo roucoulait ? | 4 · 🦉 Hibou Savant | `dodo bird call sound effect` |
| 83 | `card_83` | homard | Brrrrrr ! | Le homard bourdonne. | 4 · 🦉 Hibou Savant | `lobster buzzing underwater sound effect` |
| 84 | `card_84` | crabe | Grrr-grrr ! | Le crabe grogne. | 4 · 🦉 Hibou Savant | `crab clicking growling sound effect` |
| 85 | `card_85` | hanneton | Vrrrrrom ! | Le hanneton vrombit. | 4 · 🦉 Hibou Savant | `cockchafer beetle flying buzzing sound effect` |
| 86 | `card_86` | fourmi | Tsiii-tsiii ! | La fourmi stridule. | 4 · 🦉 Hibou Savant | `ant stridulation sound effect` |
| 87 | `card_87` | papillon | Clac ! Clac ! | Le papillon craque. | 4 · 🦉 Hibou Savant | `butterfly wings clicking sound effect` |
| 88 | `card_88` | chenille | Fiiiit ! | La chenille siffle. | 4 · 🦉 Hibou Savant | `caterpillar whistling sound effect` |
| 89 | `card_89` | araignée | Rrrrrrr… | L'araignée ronronne. | 4 · 🦉 Hibou Savant | `spider purring stridulation sound effect` |
| 90 | `card_90` | scorpion | Ksss-ksss ! | Le scorpion stridule. | 4 · 🦉 Hibou Savant | `scorpion hissing stridulation sound effect` |
| 91 | `card_91` | tortue | Hmpf ! Hmpf ! | La tortue grogne. | 4 · 🦉 Hibou Savant | `tortoise grunting sound effect` |
| 92 | `card_92` | poisson | Brrrop ! Brrrop ! | Le poisson grogne. | 4 · 🦉 Hibou Savant | `fish grunting underwater sound effect` |

> Cartes 80, 81, 82 (tyrannosaure, mammouth, dodo) : cris « mystère » à synthétiser, aucun enregistrement réel n'existe.

> Colonne « Recherche Internet (EN) » : à coller tel quel dans un moteur de recherche ou une banque de sons libres (freesound.org, pixabay.com/sound-effects). L'import dans le studio convertit en mono 44,1 kHz et normalise le volume automatiquement.
