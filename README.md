# Tiny Diaries

Phone-first companion site for the ECE 661 (Duke, Fall 2026) Group 7 poster
*The Cost of Vocabulary Filtering in TinyStories* (Jackel Li, Ruxin Xue, Yuhang Sun).

Scan the poster's QR code to land on a random story written by one of the models,
watch the model write it one token at a time, see the dual-LLM-judge scores, and
roll the die for another. The **How it works** tab explains the project in a few
interactive scenes.

- 40 unedited C9 continuations, each tagged:
  - **Top story** (16): picked from the top of all 7,800 judged stories in
    `judge_c9_all_stories.csv` (mean of the four scores at least 6.5, no score below 5).
    12 come from our models, 4 from the released TinyStories models.
  - **Failure sample** (24): from `key-results/p005_reproduction/judge_failure_examples.json`
    of the [project repository](https://github.com/mofan552/ece661-tinystories), which only
    keeps stories with at least one score of 3 or below.
  The die alternates between the two sets, starting with a top story.
- The diary is written on a timer, one token per step, with longer pauses after
  punctuation. Text is laid out with [pretext](https://github.com/chenglou/pretext)
  (MIT, vendored in `assets/vendor/pretext/`), so lines flow around a finger dragged
  across the page.
- Tokens are the GPT-2 BPE pieces the models use; "rare" means outside the 10,000 most
  common TinyStories tokens.
- Rebuild the data:
  `python tools/build_data.py --repo ../ece661-tinystories --all judge_c9_all_stories.csv --art <raw art dir>`
  (needs `tiktoken` and `Pillow`).

Built with [GSAP](https://gsap.com) + ScrollTrigger, [Lenis](https://lenis.darkroom.engineering)
and pretext, no build step.

## Artwork

All artwork is in the public domain; images come from the Art Institute of Chicago
open-access collection and Wikimedia Commons (Rijksmuseum, British Library, National
Gallery of Art, Cooper Hewitt and other institutions). Each story page credits its piece.
Artists: Vincent van Gogh, Giuseppe Arcimboldo, Katsushika Hokusai, Claude Monet,
Henri Rousseau, Vilhelm Hammershøi, the Limbourg brothers, L. Leslie Brooke,
Wassily Kandinsky, Gustave Caillebotte, John Bauer, Carl Larsson, Alphonse Mucha,
Johannes Vermeer, Henri de Toulouse-Lautrec, Gustav Klimt, Mary Cassatt, Howard Pyle,
Beatrix Potter, Ernst Haeckel, Théophile-Alexandre Steinlen, Odilon Redon,
Georges Seurat, Ohara Koson, Maria Sibylla Merian, John Tenniel, Kay Nielsen,
Kate Greenaway, Edmund Dulac, Albrecht Dürer, Franz Marc, Robert Delaunay,
Adriaen Coorte, Jean Siméon Chardin, W. Atlee Burpee & Co., William Morris,
John James Audubon, Winsor McCay, Jessie Willcox Smith.
