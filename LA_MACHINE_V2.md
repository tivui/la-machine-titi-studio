# La Machine V2 — projet 2027

Une La Machine personnelle, reconstruite en 3D avec un design propre, plus expressive et connectée : Wi-Fi, lumière, vibreur, et à terme écran, micro et second servo.

Projet personnel, distinct du jeu de cartes de Noah. La La Machine d'origine a été offerte et n'est plus disponible comme modèle.

---

## 1. Base de départ : ce que le firmware nous apprend

Il n'y a pas de plans matériels publiés dans le dépôt `la_machine` (ni modèles 3D ni schéma). En revanche, `src/la_machine_definitions.hrl` décrit l'électronique d'origine :

| Fonction | Composant d'origine | Détails tirés du firmware |
|---|---|---|
| Cerveau | ESP32-C3, 16 Mo de flash | partition `sounds` ≈ 13,8 Mo |
| Servo | servo standard + survolteur (boost) | 50 Hz, impulsions de 500 à 2500 µs, course utile ≈ 95°, 180° en ~1,35 s, boost activé par une broche (`SERVO_EN_BOOST_GPIO`) |
| Son | ampli I2S MAX98357A | coupé au repos via `SD_MODE` |
| Mouvements | accéléromètre LIS3DH (I2C, 0x18) | interruption câblée pour le réveil |
| Bouton | poussoir | réveil au niveau haut, pull-down |
| Batterie | LiPo + chargeur | niveau sur entrée analogique, état de charge (`STAT2`) |

Broches utilisées sur l'ESP32-C3 : GPIO 0 à 8, 10, 20 et 21. Il ne reste que le GPIO 9 (broche de démarrage). Les GPIO 18 et 19 servent à l'USB. **L'ESP32-C3 est plein**, d'où le passage à l'ESP32-S3.

La calibration servo est automatique au premier démarrage (`closed_duty`, `interrupt_duty`, voir `FLASHING-AND-CALIBRATION.md`). Une autre géométrie de bras ou un autre servo sont donc acceptés.

Pour trouver la géométrie sans la boîte :
- photos avec une règle (demander à la sœur : dessus, côté, trappe ouverte, bras sorti) et une vidéo au ralenti ;
- vidéo du README et site la-machine.fr ;
- modèles imprimables « useless box » (Printables, Thingiverse) comme point de départ mécanique.

Ne pas copier l'apparence exacte de La Machine (produit commercial) : même principe, design à soi. Vérifier la licence du dépôt d'origine avant toute redistribution.

---

## 2. Matériel envisagé

| Fonction | Choix | Remarques |
|---|---|---|
| Cerveau | **ESP32-S3**, 16 Mo de flash + PSRAM | plus de broches, assez de mémoire pour le Wi-Fi et le MP3 en même temps, géré par AtomVM |
| Servo bras | servo métal type MG90S | + module boost 5 V avec broche d'activation |
| Servo trappe (option) | second servo | trappe indépendante, feintes, « yeux » |
| Son | MAX98357A + meilleur haut-parleur | |
| Mouvements | LIS3DH | comme l'original |
| Lumière | ruban APA102 / SK9822 | SPI, simple sous AtomVM (les WS2812 demandent un timing précis) |
| Vibreur | moteur plat 10 mm + MOSFET + diode | PWM, jamais en direct sur une broche |
| Écran (option) | GC9A01 rond 240×240 | SPI, partage le bus des LEDs (CS séparés) |
| Micro (option) | micro I2S INMP441 | applaudissements, danse sur la musique |
| Présence (option) | radar mmWave ou PIR | |
| Toucher (option) | broches tactiles de l'ESP32-S3 | caresse / tapotement |
| Alimentation | voir section 3 | |

Plus tard : circuit imprimé dédié (KiCad, puis JLCPCB) pour remplacer les modules.

---

## 3. Alimentation : branchée **et** déplaçable

La V2 n'est pas condamnée au secteur. Il faut une **alimentation hybride** : batterie + USB-C, avec un circuit de *power path* (la boîte tourne sur le secteur quand elle est branchée, sur batterie sinon, et recharge en même temps).

**Composants :**
- une batterie LiPo ou 18650 (2000 à 3500 mAh) ;
- un chargeur USB-C avec power path (type IP5306, BQ24074, ou une carte ESP32-S3 qui en intègre un) ;
- la mesure de la tension batterie et la détection « secteur présent » sur deux broches.

**Comportement selon la source** (le firmware sait s'il est sur secteur) :

| | Sur secteur (« à la maison ») | Sur batterie (« en visite ») |
|---|---|---|
| Wi-Fi | toujours connecté : aperçu en direct, domotique, événements | coupé, ou bref réveil pour synchroniser |
| Lumière | pleine intensité, ambiance permanente possible | atténuée, seulement pendant les scénarios |
| Veille | légère, réactive | profonde, comme la V1 |
| Autonomie | illimitée | une soirée de démonstration sans problème, plusieurs jours en veille |

**Options de confort :**
- **socle magnétique** à connecteurs pogo ou **recharge sans fil Qi** : on la pose, elle charge, on la prend, elle part. Pas de câble à débrancher ;
- **indicateur de batterie** : couleur des LEDs au réveil, ou animation dédiée ;
- **interrupteur « mode voyage »**, déjà présent dans la V1 (`travel mode`), à garder.

Ordres de grandeur à valider au prototype : ESP32-S3 en Wi-Fi ~100-150 mA en moyenne (pics à 300+ mA) ; une vingtaine de LEDs à intensité modérée ~100-200 mA ; servo, pics de 0,5 à 1 A (le boost et la batterie doivent les encaisser sans faire redémarrer l'ESP32).

---

## 4. Possibilités

### 4.1 Plus expressive
- Lumière synchronisée : intérieur illuminé à l'ouverture, pulsation sur les temps forts, rouge quand elle est agacée.
- Vibreur : impatience, grognements, petits déplacements sur la table.
- Second servo : trappe indépendante, feintes (entrouvrir, attendre, refermer), « yeux ».
- Écran rond : yeux animés selon l'humeur, titre du son en cours.

### 4.2 Connectée (Wi-Fi)
- Mise à jour sans câble depuis le studio (OTA).
- Nouveaux sons et chorégraphies téléchargés sans rebuild complet.
- Déclenchement à distance (studio, téléphone).
- Domotique (MQTT, Home Assistant) : sonnette, minuteur, alarme.
- Événements internet : but du PSG, météo, anniversaires.
- Horloge : comportement selon l'heure et le jour.

### 4.3 Qui perçoit
- Micro : réagit aux applaudissements, se tait si la pièce est bruyante, danse sur la musique ambiante.
- Présence : s'éveille quand on passe, boude si on l'ignore.
- Toucher : la caresser la calme, la tapoter l'énerve.
- Accéléromètre : plus de gestes reconnus.

### 4.4 Personnalité
- Humeur persistante, visible et audible : s'énerve si on insiste, s'ennuie si on l'ignore.
- Modes : bureau (discrète), fête (dansante), nuit (lueur seule), jeu (cartes), démo (pour les invités, sur batterie).

### 4.5 Studio
- Aperçu en direct : la vraie boîte joue la chorégraphie pendant l'édition (Wi-Fi ou Bluetooth).
- Éditeur multipiste : servo bras, servo trappe, lumière, vibration, écran.
- Enregistrement de geste : bouger un curseur pendant la lecture, la chorégraphie est captée.
- Chorégraphie automatique depuis l'audio (déjà dans la roadmap), avec suggestion de lumière.
- Tableau de bord : batterie, source d'alimentation, humeur, statistiques.

### 4.6 Plusieurs machines
- Deux boîtes qui se répondent.
- Une boîte chez soi, une chez la famille : un appui ici fait réagir là-bas.

### 4.7 Limites connues
- Reconnaissance vocale et voix générée : impossibles en local sur ESP32/AtomVM. Faisables via un service en ligne, projet à part.
- Chaque composant demande un module Erlang : SPI et I2C simples, audio micro en temps réel plus difficile.
- **Règle firmware ↔ studio** : le studio ne doit exporter un nouveau token (`{led, …}`, `{vibrate, …}`) qu'une fois le firmware capable de l'interpréter. Un token inconnu bloque le lecteur (leçon de `{volume, V}`).

---

## 5. Nouveaux tokens envisagés (export Erlang)

```erlang
{led, R, G, B}              % couleur fixe
{led, R, G, B, DurMs}       % fondu
{led_effect, pulse | flash | off}
{vibrate, DurMs}
{vibrate, Intensity, DurMs} % 0-100
{door, Pos} / {door, Pos, DurMs}   % second servo
{display, eyes, Mood} / {display, text, <<"…">>}
```

À définir précisément au moment du firmware. Les tokens actuels (`servo`, `wait`, `mp3`) restent inchangés.

---

## 6. Feuille de route

1. **Prototype électronique, sans boîte** : ESP32-S3 et modules sur plaque d'essai. Porter le firmware (fichier des broches, `HARDWARE_REVISION` dédiée). Objectif : sons, servo et accéléromètre fonctionnent sur la table.
2. **Alimentation hybride** : power path, mesure batterie, détection secteur, modes « maison » et « visite ».
3. **Wi-Fi** : OTA depuis le studio, puis aperçu en direct. Accélère tout le reste du développement.
4. **Lumière** : module `la_machine_led.erl`, token `{led, …}`, piste « Lumière » dans l'éditeur.
5. **Vibreur** : module `la_machine_vibrator.erl`, token `{vibrate, …}`, piste « Vibration ».
6. **Mécanique** : coque imprimée en 3D, à partir d'un modèle « useless box », avec emplacements LEDs, vibreur, écran, socle de charge.
7. **Options** : micro (danse), écran, second servo, présence, toucher, domotique.
8. **Circuit imprimé dédié** une fois le prototype stabilisé.

Chaque module firmware est livré avec ses tests eunit, comme le jeu de cartes.

---

## 7. Questions ouvertes

- Carte ESP32-S3 précise : module nu ou carte de développement avec chargeur intégré ?
- Batterie : LiPo plate ou 18650 ? Selon la place dans la coque.
- Socle : pogo magnétique ou Qi ?
- Combien de LEDs et où (trappe, périmètre, dessous) ?
- Second servo dès le départ ou plus tard ?
- Branche firmware : nouvelle branche `v2` du dépôt `la_machine` (ne pas mélanger avec `custom/mes_sons`).
