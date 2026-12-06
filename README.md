# Tiny Diaries

Phone-first companion site for the ECE 661 (Duke, Fall 2026) Group 7 poster
*The Cost of Vocabulary Filtering in TinyStories* (Jackel Li, Ruxin Xue, Yuhang Sun).

Scan the poster's QR code to land on a random story written by one of the models,
watch it appear token by token as you scroll, see the dual-LLM-judge scores, add
your own score, and roll the die for another. The **How it works** tab explains the
project in a few interactive scenes.

- 24 unedited C9 continuations (20 from our 8×256 / 14×224 / 4×304 models, 4 from the
  released TinyStories models), with the judge scores stored in
  `key-results/p005_reproduction/judge_failure_examples.json` of the
  [project repository](https://github.com/mofan552/ece661-tinystories).
- Tokens are the GPT-2 BPE pieces the models use; "rare" means outside the 10,000 most
  common TinyStories tokens.
- Human scores are kept in the visitor's browser (localStorage) only.
- Rebuild the data: `python tools/build_data.py --repo ../ece661-tinystories --art <raw art dir>`
  (needs `tiktoken` and `Pillow`).

Built with [GSAP](https://gsap.com) + ScrollTrigger and [Lenis](https://lenis.darkroom.engineering),
no build step.

## Artwork

All artwork is in the public domain; images come from the Art Institute of Chicago
open-access collection and Wikimedia Commons. Each story page credits its piece.
Artists: Vincent van Gogh, Giuseppe Arcimboldo, Katsushika Hokusai, Claude Monet,
Henri Rousseau, Vilhelm Hammershøi, the Limbourg brothers, L. Leslie Brooke,
Wassily Kandinsky, Gustave Caillebotte, John Bauer, Carl Larsson, Alphonse Mucha,
Johannes Vermeer, Henri de Toulouse-Lautrec, Gustav Klimt, Mary Cassatt, Howard Pyle,
Beatrix Potter, Ernst Haeckel, Théophile-Alexandre Steinlen, Odilon Redon,
Georges Seurat.
