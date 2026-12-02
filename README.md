# Les 12 coups de midi – console de l’animateur

Site statique pour animer Les 12 coups de midi. Mode disponible : **le coup fatal**.

## Règles implémentées

1. On choisit le nombre de joueurs (2 à 12), le temps par joueur (60 s par défaut) et les niveaux de questions.
2. **Très facile** est sélectionné par défaut et propose 947 questions originales réparties dans deux banques.
3. **Facile** propose les questions de niveau facile de Quiz API v2.
4. **Intermédiaire** propose les questions de niveau normal de Quiz API v2.
5. Une question s’affiche avec sa réponse (visible par l’animateur uniquement, c’est lui qui lit la question).
6. Pendant que le joueur répond, son chrono tourne.
7. **Entrée** : bonne réponse. Le chrono du joueur s’arrête, celui du suivant démarre, nouvelle question.
8. **Espace** : mauvaise réponse. Nouvelle question, même joueur, son chrono continue.
9. **P** : pause / reprise des chronos.
10. Quand un chrono tombe à 0, le jeu se met en pause et le joueur est éliminé. **P** pour reprendre avec le joueur suivant.
11. La partie s’arrête quand il ne reste qu’un joueur avec du temps. **N** pour recommencer.

## Banques de questions

- `data/questions_faciles.json` et `data/questions_faciles_2.json` : 947 questions originales, niveau **Très facile**.
- `data/questions_quizzapi_facile.json` : **218 questions Facile** importées depuis Quiz API v2.
- `data/questions_quizzapi_normal.json` : **515 questions Intermédiaire** importées depuis le niveau normal de Quiz API v2.

Les questions qui dépendent explicitement des propositions d’un QCM et les doublons ont été écartés. Le jeu élimine aussi les questions dont le texte apparaît déjà dans une banque chargée avant elle : les questions originales restent donc prioritaires.

## Tester en local

```bash
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
```

Le site charge les quatre fichiers JSON listés ci-dessus. Il ne fonctionne pas en double-cliquant sur `index.html`.

## Publier sur GitHub Pages

Avec la CLI GitHub (`gh auth login` une fois) :

```bash
git init -b main && git add . && git commit -m "Le coup fatal"
gh repo create douze-coups --public --source=. --push
gh api -X POST repos/:owner/douze-coups/pages -f "source[branch]=main" -f "source[path]=/"
```

Le site sera disponible sur `https://<ton-pseudo>.github.io/douze-coups/` après activation de GitHub Pages.

## Sources et conditions d’utilisation

Les 947 questions du niveau **Très facile** ont été rédigées pour ce projet.

Les banques **Facile** et **Intermédiaire** proviennent de Quiz API v2. L’avis d’attribution obligatoire à conserver est : **Quiz API v2 - Jonathan Moreschi (https://quizzapi.jomoreschi.fr/)**. Les conditions de Quiz API v2 limitent l’utilisation à des usages non commerciaux et interdisent notamment de republier la base comme un jeu de données autonome ou de la revendre. Conserver cette attribution et vérifier les conditions de la source avant toute utilisation commerciale.
