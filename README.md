<div align="center">

<img src="app/icone-512.png" width="96" alt="">

# Planner

**Un planner où chaque journée remplie fait pousser une fleur.**

Tes rendez-vous, tes tâches, tes notes et tes habitudes, sur ton PC et ton téléphone.<br>
Il marche sans internet et se synchronise dès que tu as du réseau.

[**Installer**](#installer) · [Synchroniser](#synchroniser-ses-appareils) · [English](README.en.md)

<img src="docs/planner.webp" width="900" alt="Le planner sur PC et sur téléphone">

</div>

## Le cerisier

Sur la page d'accueil, il y a un cerisier au bord d'un lac. Au 1er janvier, il est nu. Chaque jour où tu avances, une fleur s'ouvre : une tâche ou une habitude cochée, une note, un objectif qui progresse, un ajout, ou un rendez-vous passé. Les anniversaires et les jours fériés ne comptent pas. En décembre, tu vois ton année d'un coup d'œil.

<div align="center"><img src="docs/cerisier.webp" width="760" alt="Le cerisier au coucher du soleil, avec les pétales qui tombent"></div>

Le décor suit la vraie vie : le soleil se couche à l'heure de ta ville, la pluie tombe quand il pleut chez toi, la lune a la bonne phase et la lanterne s'allume la nuit.

<div align="center"><img src="docs/annee.webp" width="760" alt="Le même arbre en janvier, avril, juillet et décembre"></div>

## Au quotidien

- **Écris comme tu parles.** « Dentiste mardi 14h30 », « Lire 3 fois par semaine », « Courses : lait, pâtes, œufs » : le planner reconnaît une tâche, un rendez-vous, une habitude, un objectif ou une note, et range tout seul. S'il se trompe, corrige-le d'un doigt, il s'en souvient.
- **Une note sur chaque chose**, avec une liste à cocher si tu veux.
- **Semaine, mois, année.** Glisse un rendez-vous pour le déplacer.
- **Des notes** avec des cases à cocher, du gras et des titres.
- **Des menus à toi.** Types, domaines, répétitions, rappels : ajoute les tiens, enlève les autres, avec la couleur et l'icône que tu veux.
- **Rien ne part par erreur.** Il faut confirmer deux fois pour supprimer, et la corbeille garde tout 30 jours.
- **Des habitudes et des objectifs**, avec un bilan à la fin de la semaine.
- **Les jours fériés de ton pays.** Ils suivent ta ville, avec 207 pays et territoires au choix. Tu peux en prendre deux à la fois.
- **Un accueil à ta façon.** Glisse les blocs où tu veux, cache ceux qui ne te servent pas, et range tes domaines et tes habitudes.
- **Des notifications sur Android**, le matin des jours chargés et avant tes rendez-vous. Tu choisis lesquelles.
- **La météo** de ta ville, heure par heure.
- **Du verre façon macOS 27**, plus clair ou plus teinté selon ce que tu règles.
- **En français ou en anglais.**

<div align="center"><img src="docs/vue-semaine.webp" width="440" alt="La vue semaine"> <img src="docs/vue-annee.webp" width="440" alt="La vue année"></div>

## Installer

| Ton appareil | Ce qu'il te faut |
|:--|:--|
| CachyOS, Arch | [Planner-linux.pkg.tar.xz](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.pkg.tar.xz) |
| Debian, Ubuntu, Mint | [Planner-linux.deb](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.deb) |
| Les autres Linux | [Planner-linux.AppImage](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.AppImage) |
| Windows 10 et 11 | [Planner-windows.exe](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-windows.exe) |
| Android 8 et plus | [Planner-android.apk](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-android.apk) |
| iPhone, iPad | [fram-sudo.github.io/planner](https://fram-sudo.github.io/planner/) |

<details>
<summary><b>CachyOS, Arch</b></summary>

```bash
curl -LO https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.pkg.tar.xz
sudo pacman -U Planner-linux.pkg.tar.xz
```

Pour désinstaller : `sudo pacman -R framana-planner`.

Sans terminal : dans Octopi, installe le fichier comme paquet local. Sinon prends l'AppImage, elle se lance d'un double-clic.
</details>

<details>
<summary><b>Debian, Ubuntu, Mint</b></summary>

```bash
curl -LO https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.deb
sudo apt install ./Planner-linux.deb
```
</details>

<details>
<summary><b>Les autres Linux</b></summary>

```bash
curl -LO https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.AppImage
chmod +x Planner-linux.AppImage
./Planner-linux.AppImage
```
</details>

<details>
<summary><b>Windows</b></summary>

Ouvre `Planner-windows.exe`, il s'installe tout seul. Windows affiche un écran bleu « Windows a protégé votre ordinateur », parce que je n'ai pas payé de certificat de signature. Clique sur **Informations complémentaires**, puis **Exécuter quand même**.
</details>

<details>
<summary><b>Android</b></summary>

Ouvre `Planner-android.apk` sur ton téléphone. La première fois, Android te demande d'autoriser ton navigateur à installer des applis : accepte, puis reviens en arrière. 
</details>

<details>
<summary><b>iPhone et iPad</b></summary>

1. Ouvre [fram-sudo.github.io/planner](https://fram-sudo.github.io/planner/) dans Safari.
2. Touche **Partager**, puis **Sur l'écran d'accueil**.
3. Ouvre le planner depuis sa nouvelle icône, et commence là.

Passe bien par l'icône : dans un simple onglet, iOS peut effacer tes données au bout de quelques jours. Après la première ouverture, il marche sans internet.
</details>

## Mettre à jour

Le logiciel et l'appli Android regardent une fois par jour s'il y a du nouveau, et te proposent de l'installer. Pour vérifier toi-même : **Réglages > À propos > Vérifier**, puis **Installer**. Le planner télécharge la nouvelle version, vérifie que c'est le bon fichier et l'installe. Tes données restent. Sous Linux, ton mot de passe est demandé pour installer. La web app se met à jour toute seule.

## Les notifications, sur Android

Dans **Réglages > Notifications**, active **Sur ce téléphone**. Tu reçois :

- un résumé le matin, à l'heure que tu veux, seulement les jours où tu as quelque chose ;
- un rappel avant l'heure, pour les évènements où tu en as mis un.

Tu choisis ce qui te prévient par domaine, ou évènement par évènement avec **Me prévenir**. Elles arrivent même quand le planner est fermé. Par contre, ce que tu ajoutes depuis un autre appareil compte à partir du moment où tu ouvres le planner sur ton téléphone.

## Synchroniser ses appareils

Au départ, tout reste sur ton appareil. Pour retrouver ton planner ailleurs, tu as trois façons de faire.

### Avec MEGA, partout

Dans **Réglages > Synchronisation > MEGA**, entre ton compte. Fais pareil sur tes autres appareils et c'est fini. Tout tient dans un seul fichier, `Planner/planner.json.gz`, que tous tes appareils lisent et mettent à jour. Quelques secondes après une modif, elle part. Les autres appareils la prennent dans la minute, ou dès que tu les ouvres.

Prends plutôt [un compte MEGA gratuit](https://mega.nz/register) juste pour ça. Ton mot de passe n'est pas gardé, mais la session reste sur l'appareil et elle donne accès à tout le compte.

### Avec un dossier, entre PC

Si tu as déjà Google Drive, MEGAsync ou Syncthing sur ton PC, choisis un de leurs dossiers dans **Réglages > Synchronisation > Un dossier de ce PC**. Ça marche dans le logiciel Linux et Windows.

Avec MEGAsync, prends le dossier `Planner` à la racine de ton compte : tes téléphones reliés à MEGA lisent le même.

### Avec un fichier, à la main

**Réglages > Sauvegarde > Exporter** met tout ton planner dans un fichier. Ouvre-le sur l'autre appareil avec **Importer**. Il est fusionné avec ce qu'il y a déjà, il n'écrase rien. Sur iPhone, **Synchronisation > iCloud Drive** le range directement dans tes fichiers.

### Et si je modifie la même chose sur deux appareils ?

Le planner garde les deux. Tu changes le lieu d'un rendez-vous sur le PC et l'heure sur le téléphone, sans réseau : à la synchro, tu as le nouveau lieu et la nouvelle heure. Deux paragraphes ajoutés dans la même note se retrouvent tous les deux dedans. Si c'est exactement le même champ, la modif la plus récente gagne.

## Tes données

- Il n'y a pas de compte Planner, pas de pub et pas de statistiques.
- Tout est enregistré sur ton appareil. Si tu relies MEGA, une copie va dans **ton** compte, chiffrée de bout en bout par MEGA.
- Dans un dossier synchronisé, le fichier n'est pas chiffré par le planner. Google peut donc le lire si tu le mets dans Google Drive.
- La météo vient d'[Open-Meteo](https://open-meteo.com/), qui reçoit seulement le nom et la position de ta ville.

## Pour bidouiller

Pas de framework et pas d'étape de compilation pour l'appli : du HTML, du CSS et du JavaScript.

```bash
git clone https://github.com/Fram-sudo/planner && cd planner
npm run web                       # la web app sur http://localhost:8080
npm test                          # les tests
cd pc && npm install && npm start # le logiciel PC
```

| Dossier | Dedans |
|:--|:--|
| `app/` | L'appli, la même partout. `moteur.js` fusionne, `phrases.js` comprend ce que tu écris, `nuages.js` parle à MEGA et aux dossiers, `peintre.js` prépare le décor, `scene.js` l'anime |
| `pc/` | Le logiciel Linux et Windows (Electron) |
| `android/` | L'appli Android |
| `outils/` | La version, les jours fériés et les images du README. `outils/dessin/` fait pousser l'arbre et sculpte la lanterne |
| `tests/` | Les tests, avec un faux serveur MEGA |

<details>
<summary><b>Sortir une version</b></summary>

1. Change `version` dans `package.json` et ajoute la section dans `NOUVEAUTES.md`.
2. Lance `npm run prepare-appli`, puis envoie sur `main`. La web app se met à jour toute seule.
3. GitHub voit le nouveau numéro, fabrique les logiciels, ouvre ceux de Linux et Windows pour vérifier qu'ils démarrent, et met tout dans Releases.

Pour un essai sans rien sortir : **Actions > Sortie > Run workflow**, sans cocher la case.

La clé qui signe l'appli Android est dans le secret `ANDROID_CLE` du dépôt. Il ne faut jamais la changer, sinon Android refuse les mises à jour.
</details>

## Licence

[MIT](LICENSE). Créé par **Framana**. La synchro MEGA utilise [megajs](https://github.com/qgustavor/mega) et la météo [Open-Meteo](https://open-meteo.com/).

Les jours fériés (`app/feries.js`) viennent de [date-holidays](https://github.com/commenthol/date-holidays), d'après Wikipédia. Ce fichier-là est sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr).
