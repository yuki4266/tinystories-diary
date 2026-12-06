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
- Drag a finger across the diary and the story's own little object (a die-cut sticker
  in `img/obj/<story id>.webp`) floats above the fingertip; the lines part around it.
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

### Diary objects

Each story has a sticker cut out of a public-domain or CC0 image (background removed
with [rembg](https://github.com/danielgatis/rembg), white die-cut edge added).

| Story | Source image | Where |
|---|---|---|
| `duck-song` | Twee eenden op besneeuwde rietover, RP-P-1999-403 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Twee_eenden_op_besneeuwde_rietover,_RP-P-1999-403.jpg>), CC0 |
| `hello-spider` | Avicularia-avicularia | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Avicularia-avicularia.jpg>), Public domain |
| `ice-cream` | The White Rabbit (Tenniel) - The Nursery Alice (1890) - BL | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:The_White_Rabbit_(Tenniel)_-_The_Nursery_Alice_(1890)_-_BL.jpg>), CC0 |
| `big-cabinet` | Key (ca. 1808–13) | [The Met](https://www.metmuseum.org/art/collection/search/190455), CC0 |
| `emma-flowers` | Pierre-Joseph Redouté - Rosa Canina Burboniana | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Pierre-Joseph_Redouté_-_Rosa_Canina_Burboniana.jpg>), Public domain |
| `kind-witch` | Vase with witch ball, New England Glass Company (1850–75) | [The Met](https://www.metmuseum.org/art/collection/search/9190), CC0 |
| `carrot-nap` | Carotte rouge demi-longue de Chantenay Vilmorin-Andrieux 1904 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Carotte_rouge_demi-longue_de_Chantenay_Vilmorin-Andrieux_1904.png>), Public domain |
| `tiger-bunny` | Marc - Tiger | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Marc_-_Tiger.jpg>), Public domain |
| `airplane` | Le 28 août 1909 Louis Blériot bat le record du monde de vitesse au Meeting de Champagne à Reims, sur Blériot XI à moteur E.N.V | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Le_28_août_1909_Louis_Blériot_bat_le_record_du_monde_de_vitesse_au_Meeting_de_Champagne_à_Reims,_sur_Blériot_XI_à_moteur_E.N.V.jpg>), Public domain |
| `prune` | Pomological Watercolor POM00004851 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Pomological_Watercolor_POM00004851.jpg>), Public domain |
| `jenny-helps` | Kettle (12th century) | [The Met](https://www.metmuseum.org/art/collection/search/449024), CC0 |
| `pumpkin-talks` | Mother Earth's Children p.53 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Mother_Earth's_Children_p.53.jpg>), Public domain |
| `willa-door` | Door knocker (ca. 1550) | [The Met](https://www.metmuseum.org/art/collection/search/203942), CC0 |
| `red-bird` | Robert Havell after John James Audubon, Cardinal Grosbeak, 1833, NGA 32300 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Robert_Havell_after_John_James_Audubon,_Cardinal_Grosbeak,_1833,_NGA_32300.jpg>), CC0 |
| `toy-car` | Speelgoedmuseum Deventer, tin toy car, pic5 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Speelgoedmuseum_Deventer,_tin_toy_car,_pic5.JPG>), CC0 |
| `medicine` | Spoon, Benjamin Wynkoop (1700–1725) | [The Met](https://www.metmuseum.org/art/collection/search/7828), CC0 |
| `fox-night` | American Red-Fox, Vulpus Fulvus, Desm, Male - DPLA - 89ee457e8385f01552615e0d982fce8a | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:American_Red-Fox,_Vulpus_Fulvus,_Desm,_Male_-_DPLA_-_89ee457e8385f01552615e0d982fce8a.jpg>), Public domain |
| `pumpkin` | 17th c Sun and Moon Engraved Image, hand-colored | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:17th_c_Sun_and_Moon_Engraved_Image,_hand-colored.jpg>), Public domain |
| `sea-bird` | Bird page from The Manga - Vanderbilt Fine Arts Gallery - 1974.030 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Bird_page_from_The_Manga_-_Vanderbilt_Fine_Arts_Gallery_-_1974.030.tif>), Public domain |
| `shy-duck` | 181 Nymphaea candida | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:181_Nymphaea_candida.jpg>), Public domain |
| `tiger-guitar` | Guitar, Joseph Benedid (1787) | [The Met](https://www.metmuseum.org/art/collection/search/503430), CC0 |
| `hole-in-wall` | Netsuke of Mouse (19th century) | [The Met](https://www.metmuseum.org/art/collection/search/59161), CC0 |
| `giant-crown` | Illuminated membrane, with portrait of Elizabeth, 1572 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Illuminated_membrane,_with_portrait_of_Elizabeth,_1572.jpg>), Public domain |
| `bear-whip` | N.C. Miller Egg-Beaters - DPLA - 4bc9e4e272f2999e6bfe76e020a3355e (page 1) | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:N.C._Miller_Egg-Beaters_-_DPLA_-_4bc9e4e272f2999e6bfe76e020a3355e_(page_1).jpg>), Public domain |
| `bear-glitch` | Sugar Bowl, Fenton's Works (1847–48) | [The Met](https://www.metmuseum.org/art/collection/search/7959), CC0 |
| `rainy-garden` | Parasol, Dupuy (1885–90) | [The Met](https://www.metmuseum.org/art/collection/search/157400), CC0 |
| `velvet-blanket` | Amanita-muscaria-gramberg-1913-pilzederheimatei00gram 0143 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Amanita-muscaria-gramberg-1913-pilzederheimatei00gram_0143.jpg>), Public domain |
| `lost-doll` | Doll (late 18th century) | [The Met](https://www.metmuseum.org/art/collection/search/156463), CC0 |
| `bell` | Hand Bell (19th century) | [The Met](https://www.metmuseum.org/art/collection/search/501733), CC0 |
| `grandma-kitchen` | Jug | [The Met](https://www.metmuseum.org/art/collection/search/250066), CC0 |
| `club` | Lautrec ambassadeurs, aristide bruant (poster) 1892 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Lautrec_ambassadeurs,_aristide_bruant_(poster)_1892.jpg>), Public domain |
| `ladder` | Houghton Agr 209.10 - Brookshaw, Pomona Britannica, apples | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Houghton_Agr_209.10_-_Brookshaw,_Pomona_Britannica,_apples.jpg>), Public domain |
| `armchair` | Armchair (ca. 1755) | [The Met](https://www.metmuseum.org/art/collection/search/182), CC0 |
| `pirate` | Bicorne, Shannon, Miller & Crane (late 19th century) | [The Met](https://www.metmuseum.org/art/collection/search/168313), CC0 |
| `bunny` | An-Original-Illustration-Of-Peter-Rabbit-From-1902-Author-Beatrix-Potter | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:An-Original-Illustration-Of-Peter-Rabbit-From-1902-Author-Beatrix-Potter.jpg>), Public domain |
| `blue-glove` | Glove (ca. 1600) | [The Met](https://www.metmuseum.org/art/collection/search/227647), CC0 |
| `black-cat` | Steinlen - cat-and-goldfish | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Steinlen_-_cat-and-goldfish.jpg>), Public domain |
| `spider` | Spin Araignée, RP-P-1941-156 | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Spin_Araignée,_RP-P-1941-156.jpg>), CC0 |
| `picnic` | Basket (19th century) | [The Met](https://www.metmuseum.org/art/collection/search/62202), CC0 |
| `comfy-bed` | Cradle (ca. 1650–80) | [The Met](https://www.metmuseum.org/art/collection/search/189156), CC0 |
