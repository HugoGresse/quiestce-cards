# Qui est-ce ? — cartes perso

Génère des cartes personnalisées pour le jeu **Qui est-ce ?** à partir de tes propres photos, prêtes à imprimer en recto verso et à découper.

👉 **https://hugogresse.github.io/quiestce-cards/**

Tout tourne dans le navigateur : les photos ne quittent jamais ton appareil (sauf vers OpenRouter si tu actives l’IA).

## Utilisation

1. **Photos** : glisse tes photos. Le nom du fichier devient le nom affiché (`Yohann.jpg` → **YOHANN**, `Jean_Pierre.jpg` → **JEAN PIERRE**). Le nom reste modifiable.
2. **IA (optionnel)** : avec une clé API [OpenRouter](https://openrouter.ai/keys), un modèle d’image redessine chaque photo avec le même cadrage et le même fond bleu clair. Modèle et consigne modifiables. On peut basculer photo originale / IA carte par carte.
3. **Cartes** : glisse sur une carte pour recadrer, curseur pour zoomer, double-clic pour réinitialiser. Les cartes sont gardées dans le navigateur (IndexedDB).
4. **Imprimer** : 4 PDF A4 recto verso :

| Fichier                        | Contenu                          | Format                   |
| ------------------------------ | -------------------------------- | ------------------------ |
| `qui-est-ce-plateau-rouge.pdf` | cartes à glisser dans le plateau | 3 × 3,8 cm, 42 par page  |
| `qui-est-ce-plateau-vert.pdf`  | idem, vert                       | 3 × 3,8 cm               |
| `qui-est-ce-plateau-bleu.pdf`  | idem, bleu                       | 3 × 3,8 cm               |
| `qui-est-ce-cartes.pdf`        | cartes à piocher                 | 6,3 × 8,8 cm, 9 par page |

### Impression

- A4, **taille réelle (100 %)**, recto verso **bord long** (option bord court dans l’app).
- Pages impaires = recto, paires = verso ; le verso est déjà mis en miroir.
- Les cartes sont jointives avec un fond perdu de 1,5 mm autour de la grille : un trait de coupe par ligne, guidé par les repères noirs dans les marges.

## Développement

```bash
bun install
```

```bash
bun run dev
```

```bash
bun test && bun run typecheck && bunx biome check .
```

Stack : Vite + TypeScript, rendu des cartes sur `<canvas>` à 300 DPI, PDF avec [jsPDF](https://github.com/parallax/jsPDF). Déployé sur GitHub Pages par `.github/workflows/pages.yaml` à chaque push sur `main`.

Projet perso, non affilié à Hasbro.
