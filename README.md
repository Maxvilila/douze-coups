# Les 12 coups de midi – console de l’animateur

Site statique pour animer Les 12 coups de midi. Mode disponible : **le coup fatal**.

## Règles implémentées

1. On choisit le nombre de joueurs (2 à 12), le temps par joueur (60 s par défaut) et le niveau des questions.
2. Le niveau **Très facile** est sélectionné par défaut et propose une banque de 947 questions originales réparties en 18 thèmes.
3. Les niveaux Débutant, Confirmé et Expert donnent accès à la banque complémentaire OpenQuizzDB ; ils peuvent être activés en plus du niveau Très facile.
4. Une question s’affiche avec sa réponse (visible par l’animateur uniquement, c’est lui qui lit la question).
5. Pendant que le joueur répond, son chrono tourne.
6. **Entrée** : bonne réponse. Le chrono du joueur s’arrête, celui du suivant démarre, nouvelle question.
7. **Espace** : mauvaise réponse. Nouvelle question, même joueur, son chrono continue.
8. **P** : pause / reprise des chronos.
9. Quand un chrono tombe à 0, le jeu se met en pause et le joueur est éliminé. **P** pour reprendre avec le joueur suivant.
10. La partie s’arrête quand il ne reste qu’un joueur avec du temps. **N** pour recommencer.

## Tester en local

```bash
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
```

(Le site charge `data/questions_faciles.json` et `data/questions.json` : il ne fonctionne pas en double-cliquant sur `index.html`.)

## Publier sur GitHub Pages

Avec la CLI GitHub (`gh auth login` une fois) :

```bash
git init -b main && git add . && git commit -m "Le coup fatal"
gh repo create douze-coups --public --source=. --push
gh api -X POST repos/:owner/douze-coups/pages -f "source[branch]=main" -f "source[path]=/"
```

Le site sera disponible sur `https://<ton-pseudo>.github.io/douze-coups/` après une minute ou deux.

## Régénérer les questions OpenQuizzDB

`data/questions.json` est produit à partir du miroir GitHub d’OpenQuizzDB :

```bash
git clone --depth 1 https://github.com/Zeuh/OpenQuizzDB.git
python3 tools/build_questions.py OpenQuizzDB/data
```

Le script garde les questions en français, écarte celles qui ne se comprennent qu’avec les propositions d’un QCM
(« parmi », « lequel »…), les réponses trop longues et quelques thèmes pour adultes. Cinq fichiers sources
contiennent du JSON invalide et sont ignorés. La banque originale `data/questions_faciles.json` est indépendante
et n’est pas écrasée par cette régénération.

## Licence des données

Les 947 questions du niveau Très facile ont été rédigées pour ce projet. Les questions complémentaires viennent
d’[OpenQuizzDB](https://www.openquizzdb.org/) et sont sous licence
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr).
