# Nouveautés

## 1.12.0

- **Écris, il trie.** Tâche, rdv, habitude, objectif, note ou anniversaire : le planner reconnaît ce que tu écris et te le montre avant de valider. S'il se trompe, touche le bon type et il s'en souvient.
- **Il comprend plus de phrases** : "du 12 au 25 juillet", "3 fois par semaine", "avant vendredi", "le 5 de chaque mois", "demain matin", "pendant 1h30".
- **Une heure limite.** "Rendre le rapport jusqu'à 23h" veut dire que tu as jusqu'à 23h pour le faire. Une fois l'heure passée, elle passe en rouge.
- **Une note sur chaque chose.** Écris-la après deux-points, "Courses : lait, pâtes, œufs" devient une liste à cocher. Elle se voit et s'ouvre directement sous le titre.
- **Semaine plus lisible** : les rdv courts tiennent sur une ligne, et ceux d'avant 7h sont à leur vraie heure.
- **Corrigé** : une répétition mensuelle le 31 sautait les mois plus courts, et les boutons Case et Liste des notes en anglais.

## 1.11.0

- **Un nouveau style, inspiré de macOS 27.** Sur PC, la colonne touche le bord de la fenêtre, ses icônes sont en couleur et la barre du haut reste en place. Partout, les reliefs sont plus légers. L'image de l'accueil ne bouge pas.
- **Le verre se règle**, de clair à teinté, dans Réglages puis Apparence. Chaque appareil garde le sien.

## 1.10.0

- **Une fleur dès que ta journée a compté.** En plus des choses cochées, des habitudes et des notes : un objectif qui avance, un ajout dans le planner, et un rendez-vous à une heure précise, une fois passé. Toujours une par jour au plus.
- **Un type Anniversaire**, avec son gâteau : il revient chaque année, dure toute la journée, et ne donne pas de fleur. Ceux que tu as déjà sont reconnus tout seuls.

## 1.9.0

- **Moins de batterie, même rendu.** Le décor reste à 60 images par seconde ou plus quand tu es là, même sur un écran 144 ou 240 Hz. Il ralentit quand tu ne touches à rien, se fige quand personne ne regarde, et repart au premier geste.
- Hors de l'accueil, plus rien ne tourne en fond. Et la synchro MEGA s'espace quand tu n'es pas devant.
- Sur PC, Réglages est en bas à gauche, toujours visible, avec la version du planner juste en dessous.

## 1.8.0

- **Le planner te prévient quand une mise à jour est sortie.** Il regarde une fois par jour, te montre les nouveautés et te propose de l'installer. Rien ne s'installe sans ton accord.
- « Plus tard » le repousse au lendemain. Un point rouge reste sur Réglages en attendant.

## 1.7.3

- Le planner reste rapide même avec des années d'évènements dedans.
- Un anniversaire le 29 février s'affiche le 28 les années qui n'ont pas de 29.

## 1.7.2

- **Un point par évènement sous la date**, à la couleur de son domaine, dans la vue Année et le petit calendrier. Plus il y en a, plus ils sont petits : tu les vois tous et la case garde sa taille.
- Les jours où tu as fait quelque chose ont maintenant une petite fleur, pour ne pas les confondre avec un évènement.

## 1.7.1

- Plusieurs évènements le même jour : la pastille de la vue Année prend une couleur par domaine, trois au plus. Pareil pour les points du petit calendrier.
- Un clic ne se perd plus quand la page se redessine au même moment, par exemple pendant une synchro.
- Si une page n'arrive pas à s'afficher, elle dit pourquoi au lieu de ne rien faire.

## 1.7.0

- **Notifications sur Android.** Un résumé le matin des jours où tu as quelque chose, à l'heure que tu veux, et un rappel avant l'heure si tu en choisis un. Ça marche même quand le planner est fermé. À activer dans Réglages > Notifications.
- Tu choisis ce qui te prévient : par domaine, ou évènement par évènement avec « Me prévenir ».
- Touche une notification, le planner s'ouvre sur la bonne journée.
- La vue Année affiche les anniversaires et tout ce qui revient chaque année.
- Les couleurs foncées se voient mieux dans le calendrier.

## 1.6.0

- **Un seul fichier pour tout ton planner.** `Planner/planner.json.gz`, lu et mis à jour par tous tes appareils. Les anciens fichiers sont repris dedans, puis effacés de MEGA.
- Mets tous tes appareils à jour : une version plus ancienne ne sait pas lire ce fichier.

## 1.5.3

- **MEGA : la synchro voit enfin les derniers fichiers.** MEGA donne une liste qui peut dater, et le planner ne demandait pas ce qui avait changé depuis. Du coup il renvoyait son fichier à chaque essai, n'effaçait pas les anciens, et finissait par dire « Nuage injoignable ».
- Les fichiers en trop dans le dossier Planner s'effacent tout seuls.
- Mise à jour sous Linux : si le planner n'a pas le droit de demander ton mot de passe, il te dit de le fermer et de le rouvrir.

## 1.5.2

- **MEGA : plus de « Compte à reconnecter » pour rien.** Quand le fichier d'un autre appareil manquait, le planner croyait que ta connexion était refusée. Maintenant il réessaie, et la page Synchro dit ce qui coince.
- **MEGA : un seul fichier par appareil.** Fini les copies (1), (2), (3)... Chaque appareil range les siennes tout seul à sa première synchro.
- **MEGA : le dossier Planner se remplit aussi sur ton PC avec MEGAsync.** Il manquait à nos fichiers une empreinte que MEGAsync exige.
- « Tes dates » montre aussi tout ce qui revient chaque année, même ajouté depuis le calendrier.
- Une date ajoutée depuis « Tes dates » reste dans la liste, même sans compte à rebours.
- Si tu oublies de choisir la date, le calendrier s'ouvre tout seul. Avant, le message était caché derrière la fenêtre.

## 1.5.1

- **La mise à jour du logiciel PC est plus solide.** Si le téléchargement se fige ou se coupe, elle reprend toute seule là où elle en était. Si l'installation rate, elle garde le fichier pour l'essai suivant.
- Elle te dit ce qui bloque : GitHub injoignable, une fenêtre de mot de passe qui attend, ou un autre logiciel en train d'installer quelque chose.
- Elle marche aussi quand GitHub limite les vérifications, ce qui arrive sur une connexion partagée.

## 1.5.0

- **Un rdv peut durer toute la journée.** Un interrupteur remplace les heures de début et de fin. Tu peux aussi l'écrire : « Formation demain toute la journée ».
- **La couleur que tu veux pour tes domaines**, avec une palette ou un code comme `#ff4058`.
- **77 icônes** au lieu de 14, rangées par famille, avec une recherche. Tu peux aussi en donner une à tes types, comme un gâteau pour « Anniversaire ».
- Dans la semaine sur PC, les rdv sans heure se lisent mieux.

## 1.4.0

- **Deux confirmations avant de supprimer**, et une corbeille dans les réglages. Ce que tu supprimes y reste 30 jours.
- **De nouveaux menus**, avec un calendrier et une horloge : écris l'heure, glisse dessus ou utilise la molette.
- **Tu changes ce qu'il y a dans les menus.** Ajoute un type « Examen », une répétition « toutes les 4 semaines » ou un rappel « 2 h avant », et supprime ceux qui ne te servent pas.
- **La page Synchronisation est plus claire**, et tu peux ranger une copie dans iCloud Drive ou un autre nuage depuis ton téléphone.
- Sur téléphone, les fenêtres montent du bas et se ferment en glissant. Le bouton Enregistrer reste sous le pouce, et les jours vides de la semaine prennent moins de place.
- Sur PC, la colonne de gauche ne bouge plus quand tu descends dans la page.

Mets tous tes appareils à jour : une version plus ancienne ne comprend pas les nouvelles répétitions.

## 1.3.0

- **L'animation suit la vitesse de ton écran.** Elle était limitée à 30 images par seconde. Maintenant, c'est la carte graphique qui anime le décor. Si un appareil a du mal, le dessin devient un peu moins fin pour rester fluide.
- **Le cerisier est redessiné en entier**, avec un tronc tordu, une vraie écorce, de la mousse et des racines qui s'enfoncent dans la terre.
- **La lanterne est en pierre**, et sa flamme éclaire l'herbe et le tronc la nuit. Sur téléphone, elle est enfin bien posée sur la berge.
- Des rochers, de l'herbe qui plie avec le vent, et des pétales qui s'accumulent au pied de l'arbre au fil de l'année.

## 1.2.0

- **Ton accueil comme tu veux.** Touche « Modifier l'accueil » en bas de la page, puis glisse les blocs. Le moins en cache un, et tu le remets quand tu veux. Le PC et le téléphone gardent chacun leur disposition.
- **Tout se change et se supprime** : habitudes, domaines (nom, couleur, icône, ordre), dates importantes, tâches et notes. Les trois points à côté d'une ligne ouvrent son menu.
- **Les réglages sont un vrai menu**, avec une page par sujet.
- **Les jours fériés suivent ta ville.** Il y a 207 pays et territoires. Tu peux choisir la région, ajouter un deuxième pays et couper les jours que tu ne veux pas. Les fêtes qui suivent la lune sont données à un jour près.
- Une date importante peut revenir chaque année, pour les anniversaires.
- Sur PC, le planner prend toute la largeur de l'écran, avec trois colonnes quand il y a la place.
- La semaine tient dans une barre, avec un rond sur le jour choisi. Sur téléphone, glisse le doigt dessus pour changer de semaine.
- La météo prend la bonne ville. « Pau » donnait celle de Paulista, au Brésil. Les réglages affichent maintenant le pays, et tu peux écrire « Pau, Espagne » pour préciser.

## 1.1.0

- Le planner se met à jour depuis ses réglages : **Vérifier**, puis **Installer**. Il télécharge la version, contrôle le fichier et redémarre. Rien ne se fait sans toi.
- La bonne icône partout. Avant, le thème Linux pouvait en mettre une autre, et l'iPhone montrait des coins noirs.
- Le paquet pour CachyOS et Arch s'appelle maintenant `framana-planner`, et Octopi peut installer son fichier.

Si tu as la 1.0.0 sur CachyOS ou Arch, enlève-la d'abord avec `sudo pacman -R planner`. Tes données restent.

## 1.0.0

La première version.

- Le planner s'installe sur Linux, Windows et Android, et s'ajoute à l'écran d'accueil sur iPhone et iPad.
- Il marche sans internet.
- La synchro passe par ton compte MEGA, ou par un dossier de ton PC (Google Drive, MEGAsync, Syncthing).
- Tu peux exporter tout le planner dans un fichier et le fusionner sur un autre appareil.
- Le cerisier : une fleur par jour où tu avances, le vrai ciel de ta ville, la vraie lune.
- Français et anglais.
