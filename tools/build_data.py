"""Build data/stories.json and the resized artwork from the project repository.

Run from the site root with a Python that has tiktoken and Pillow:
    python tools/build_data.py --repo ../ece661-tinystories --art /path/to/raw/art

Two sets of judged C9 continuations:
- "failure": rows of key-results/p005_reproduction/judge_failure_examples.json,
  which only keeps stories with at least one score of 3 or below.
- "good": rows of judge_c9_all_stories.csv (all 8,550 judged stories), picked
  from the top of the mean-of-four ranking.
Scores are the dual-judge values stored there; nothing is re-scored here.
Model averages are recomputed from the full CSV.
"""

import argparse
import ast
import csv
import json
from pathlib import Path

import tiktoken
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

ARCH = {
    'ref': ('8 layers × 256 wide', '19.70M params', 'reference'),
    'deep_narrow': ('14 layers × 224 wide', '20.18M params', 'deep & narrow'),
    'shallow_wide': ('4 layers × 304 wide', '20.35M params', 'shallow & wide'),
    'deep_backbone': ('14 layers × 192 wide', '16.26M params', 'deep backbone'),
    'shallow_backbone': ('4 layers × 368 wide', '25.76M params', 'shallow backbone'),
}
DATA = {
    'full': ('Full TinyStories', 'every story, 461M tokens'),
    'topk': ('Common words only', 'only stories whose every token is in the 5,598 most frequent'),
    'rand': ('Matched random half', 'a random subset the same size as common-only'),
}
RELEASED = {  # name, layers, hidden width (from the released model configs)
    'released_28m': ('TinyStories-28M', 8, 512),
    'released_33m': ('TinyStories-33M', 4, 768),
    'released_2layers_33m': ('TinyStories-2Layers-33M', 2, 1024),
    'released_1layer_21m': ('TinyStories-1Layer-21M', 1, 1024),
}

# idx = position among the C9 rows of judge_failure_examples.json
FAILURES = [
    dict(idx=66, id='fox-night', title='The Fox Who Lent the Night a Blanket', theme='starry',
         art=('starry.jpg', 'Vincent van Gogh', 'Starry Night over the Rhône', '1888', 'Musée d’Orsay · Wikimedia Commons')),
    dict(idx=91, id='pumpkin', title='The Pumpkin Who Said Hello to the Sun', theme='arcimboldo',
         art=('arcimboldo.jpg', 'Giuseppe Arcimboldo', 'Vertumnus', 'c. 1591', 'Skokloster Castle · Wikimedia Commons')),
    dict(idx=86, id='sea-bird', title='A Bird, a Boat, a Very Blue Sky', theme='hokusai',
         art=('hokusai.jpg', 'Katsushika Hokusai', 'Under the Wave off Kanagawa', '1830/33', 'Art Institute of Chicago')),
    dict(idx=69, id='shy-duck', title='The Shy Duck at the Pond Party', theme='monet',
         art=('monet.jpg', 'Claude Monet', 'Water Lilies', '1906', 'Art Institute of Chicago')),
    dict(idx=39, id='tiger-guitar', title='The Tiger Who Played Guitar', theme='rousseau',
         art=('rousseau.jpg', 'Henri Rousseau', 'Surprised!', '1891', 'National Gallery, London · Wikimedia Commons')),
    dict(idx=68, id='hole-in-wall', title='The Hole in Sally’s Wall', theme='hammershoi',
         art=('hammershoi.jpg', 'Vilhelm Hammershøi', 'Interior. The Music Room, Strandgade 30', '1907', 'Art Institute of Chicago')),
    dict(idx=113, id='giant-crown', title='The Big and Ugly Giant Crown', theme='manuscript',
         art=('tres_riches.jpg', 'Limbourg brothers', 'Très Riches Heures du Duc de Berry, January', 'c. 1412–16', 'Musée Condé · Wikimedia Commons')),
    dict(idx=106, id='bear-whip', title='Diva the Bear Borrows a Whisk', theme='storybook',
         art=('bears.jpg', 'L. Leslie Brooke', 'The Story of the Three Bears', '1904', 'Wikimedia Commons')),
    dict(idx=83, id='bear-glitch', title='Diva and the Sugar (Glitched)', theme='kandinsky',
         art=('kandinsky8.jpg', 'Wassily Kandinsky', 'Composition VIII', '1923', 'Guggenheim · Wikimedia Commons')),
    dict(idx=104, id='rainy-garden', title='The Boy Who Waited Out the Rain', theme='caillebotte',
         art=('caillebotte.jpg', 'Gustave Caillebotte', 'Paris Street; Rainy Day', '1877', 'Art Institute of Chicago')),
    dict(idx=81, id='velvet-blanket', title='The Velvet Blanket in the Clearing', theme='bauer',
         art=('bauer.jpg', 'John Bauer', 'Princess Tuvstarr Gazing into the Forest Tarn', '1913', 'Nationalmuseum · Wikimedia Commons')),
    dict(idx=74, id='lost-doll', title='Grace and the Very Organized Room', theme='larsson',
         art=('larsson.jpg', 'Carl Larsson', 'Brita’s Forty Winks', '1894–99', 'Nationalmuseum · Wikimedia Commons')),
    dict(idx=119, id='bell', title='Julia and the Graceful Bell', theme='mucha',
         art=('mucha_zodiac.jpg', 'Alphonse Mucha', 'Zodiaque (La Plume)', '1896–97', 'Art Institute of Chicago')),
    dict(idx=64, id='grandma-kitchen', title='Grandma, Jenny and the Clumsy Dinner', theme='vermeer',
         art=('vermeer.jpg', 'Johannes Vermeer', 'The Milkmaid', 'c. 1660', 'Rijksmuseum · Wikimedia Commons')),
    dict(idx=63, id='club', title='Jack and Joe Find a Club', theme='lautrec',
         art=('lautrec.jpg', 'Henri de Toulouse-Lautrec', 'At the Moulin Rouge', '1892–95', 'Art Institute of Chicago')),
    dict(idx=75, id='ladder', title='Lucy, the Ladder and the Distant Tree', theme='klimt',
         art=('klimt_tree.jpg', 'Gustav Klimt', 'Stoclet Frieze cartoon: Tree of Life', '1910–11', 'MAK Vienna · Wikimedia Commons')),
    dict(idx=73, id='armchair', title='The Girl Who Would Not Leave the Armchair', theme='cassatt',
         art=('cassatt.jpg', 'Mary Cassatt', 'Little Girl in a Blue Armchair', '1878', 'National Gallery of Art · Wikimedia Commons')),
    dict(idx=92, id='pirate', title='Alice’s Creative Pirate Costume', theme='pyle',
         art=('pyle_marooned.jpg', 'Howard Pyle', 'Marooned', '1909', 'Delaware Art Museum · Wikimedia Commons')),
    dict(idx=7, id='bunny', title='Lucy the Bunny Feels Weak', theme='potter',
         art=('potter.jpg', 'Beatrix Potter', 'The Tale of Peter Rabbit (first edition cover)', '1902', 'Wikimedia Commons')),
    dict(idx=24, id='blue-glove', title='Milo and the Leaf That Held a Glove', theme='haeckel',
         art=('haeckel.jpg', 'Ernst Haeckel', 'Kunstformen der Natur, plate 92: Filicinae', '1904', 'Wikimedia Commons')),
    dict(idx=61, id='black-cat', title='Katie’s Black Cat and the Mean Man', theme='chatnoir',
         art=('chatnoir.jpg', 'Théophile-Alexandre Steinlen', 'Tournée du Chat Noir', '1896', 'Wikimedia Commons')),
    dict(idx=13, id='spider', title='The Spider Who Only Wanted to Poke', theme='redon',
         art=('redon_spider.jpg', 'Odilon Redon', 'The Smiling Spider', '1881', 'Louvre · Wikimedia Commons')),
    dict(idx=78, id='picnic', title='The Picnic and the Tickly Tummies', theme='seurat',
         art=('seurat.jpg', 'Georges Seurat', 'A Sunday on La Grande Jatte — 1884', '1884–86', 'Art Institute of Chicago')),
    dict(idx=87, id='comfy-bed', title='The Little Girl and the Comfy Bed', theme='vangogh',
         art=('vangogh_bedroom.jpg', 'Vincent van Gogh', 'The Bedroom', '1889', 'Art Institute of Chicago')),
]

# row = 0-based data row of judge_c9_all_stories.csv
GOOD = [
    dict(row=4275, id='duck-song', title='The Shy Duck Finds Her Voice', theme='koson',
         art=('koson.jpg', 'Ohara Koson', 'Ducks in the Water', 'c. 1900–1930', 'Rijksmuseum · Wikimedia Commons')),
    dict(row=7715, id='hello-spider', title='The Spider Who Only Wanted to Say Hello', theme='merian',
         art=('merian.jpg', 'Maria Sibylla Merian', 'Metamorphosis insectorum Surinamensium, plate 18', '1705', 'British Library · Wikimedia Commons')),
    dict(row=364, id='ice-cream', title='Alice, Ben and the Ice Cream Idea', theme='tenniel',
         art=('tenniel.jpg', 'John Tenniel', 'The Nursery Alice', '1890', 'Wikimedia Commons')),
    dict(row=2624, id='big-cabinet', title='The Tiny Door Inside the Big Cabinet', theme='nielsen',
         art=('nielsen.jpg', 'Kay Nielsen', 'In Powder and Crinoline', '1913', 'Wikimedia Commons')),
    dict(row=6622, id='emma-flowers', title='Emma Picks All the Good Flowers', theme='greenaway',
         art=('greenaway.jpg', 'Kate Greenaway', 'Marigold Garden', '1885', 'Internet Archive · Wikimedia Commons')),
    dict(row=347, id='kind-witch', title='The Witch Who Smiled Gently', theme='dulac',
         art=('dulac.jpg', 'Edmund Dulac', 'Stories from Hans Andersen: The Snow Queen', '1911', 'Wikimedia Commons')),
    dict(row=2590, id='carrot-nap', title='Lucy the Bunny Gets Better', theme='durer',
         art=('durer.jpg', 'Albrecht Dürer', 'Young Hare', '1502', 'Albertina, Vienna · Wikimedia Commons')),
    dict(row=2716, id='tiger-bunny', title='The Tiger Who Let the Bunny Play', theme='marc',
         art=('marc.jpg', 'Franz Marc', 'The Tiger', '1912', 'Lenbachhaus, Munich · Wikimedia Commons')),
    dict(row=2887, id='airplane', title='Dan and the Rainbow Airplane', theme='delaunay',
         art=('delaunay.jpg', 'Robert Delaunay', 'Homage to Blériot', '1914', 'Wikimedia Commons')),
    dict(row=2951, id='prune', title='Tom Finds a Sweet Prune', theme='coorte',
         art=('coorte.jpg', 'Adriaen Coorte', 'Still Life with Five Apricots', '1704', 'Mauritshuis, The Hague · Wikimedia Commons')),
    dict(row=3950, id='jenny-helps', title='Jenny Helps Grandma Cook', theme='chardin',
         art=('chardin.jpg', 'Jean Siméon Chardin', 'The Kitchen Maid', '1738', 'National Gallery of Art · Wikimedia Commons')),
    dict(row=3832, id='pumpkin-talks', title='The Pumpkin Who Finally Had Someone to Talk To', theme='burpee',
         art=('burpee.jpg', 'W. Atlee Burpee & Co.', 'Burpee’s Farm Annual, front cover', '1895', 'Wikimedia Commons')),
    dict(row=5955, id='willa-door', title='Willa and the Door Under the Stairs', theme='morris',
         art=('morris.jpg', 'William Morris', 'Strawberry Thief (textile)', 'designed 1883', 'Cooper Hewitt · Wikimedia Commons')),
    dict(row=5503, id='red-bird', title='Jack, Sally and the Big Red Bird', theme='audubon',
         art=('audubon.jpg', 'John James Audubon (engraved by Robert Havell)', 'Cardinal Grosbeak, Birds of America', '1833', 'National Gallery of Art · Wikimedia Commons')),
    dict(row=6048, id='toy-car', title='Timmy Fits Into His Goal', theme='nemo',
         art=('nemo.jpg', 'Winsor McCay', 'Little Nemo in Slumberland, 29 September', '1907', 'Wikimedia Commons')),
    dict(row=5269, id='medicine', title='Jack Takes His Medicine', theme='jws',
         art=('jws.jpg', 'Jessie Willcox Smith', 'Morning', 'early 1900s', 'Boston Public Library · Wikimedia Commons')),
]


def model_info(key):
    if key in RELEASED:
        name, layers, width = RELEASED[key]
        return dict(kind='released', name=name, nick=name, arch=f'{layers} layers × {width} wide', params=name.rsplit('-', 1)[1],
                    layers=layers, width=width, data='Full TinyStories', data_note='trained by Eldan & Li (2023)',
                    data_tokens=461, seed='', condition=key)
    # exp-20261109-ref-s661, exp-20261110-deep_narrow-topk-s664, ...
    body = key.split('-', 2)[2]
    seed = body.rsplit('-s', 1)[1]
    cond = body.rsplit('-s', 1)[0]
    arch_key, _, data_key = cond.partition('-')
    data_key = data_key or 'full'
    arch, params, nick = ARCH[arch_key]
    data, note = DATA[data_key]
    layers, width = (int(x.split()[0]) for x in arch.split(' × '))
    return dict(kind='ours', name=f'Our {nick} model', nick=nick, arch=arch, params=params.split()[0],
                layers=layers, width=width, data=data, data_note=note,
                data_tokens=461 if data_key == 'full' else 210, seed=seed, condition=cond)


def tokenize(enc, text, allowed):
    """Split text into display tokens; byte pieces of one character are merged into one chip."""
    out, buf_ids, buf = [], [], b''
    for tid in enc.encode(text):
        buf += enc.decode_single_token_bytes(tid)
        buf_ids.append(tid)
        try:
            piece = buf.decode('utf-8')
        except UnicodeDecodeError:
            continue
        out.append(dict(t=piece, id=buf_ids[0] if len(buf_ids) == 1 else buf_ids,
                        r=int(any(i not in allowed for i in buf_ids))))
        buf_ids, buf = [], b''
    return out


SCORES = ('grammar', 'creativity', 'consistency', 'plot_coherence')


def condition_of(row):
    key = row['model_key']
    if row['cohort'] == 'released':
        return key
    return key.split('-', 2)[2].rsplit('-s', 1)[0]


def load_all(path):
    rows = list(csv.DictReader(path.open(encoding='utf-8-sig')))
    seen, uniq = set(), []
    for r in rows:  # the reference runs appear in two cohorts: count them once
        k = (r['model_key'], r['prompt_id'], r['seed'])
        if k not in seen:
            seen.add(k)
            uniq.append(r)
    avg = {}
    for r in uniq:
        a = avg.setdefault(condition_of(r), {s: [] for s in SCORES})
        for s in SCORES:
            a[s].append(float(r[s]))
    avg = {c: {s.replace('plot_coherence', 'plot'): round(sum(v) / len(v), 2) for s, v in d.items()} for c, d in avg.items()}
    return rows, uniq, avg


def story_record(s, x, tag, enc, allowed, avg, art_dir, means_sorted):
    m = model_info(x['model_key'])
    file, artist, title, year, source = s['art']
    img = Image.open(art_dir / file).convert('RGB')
    img.thumbnail((1100, 1500))
    img.save(ROOT / 'img' / f"{s['id']}.jpg", quality=80, optimize=True, progressive=True)
    age = x['age_group']
    if isinstance(age, str):
        age = ast.literal_eval(age) if age.startswith('[') else [age]
    scores = dict(grammar=float(x['grammar']), creativity=float(x['creativity']),
                  consistency=float(x['consistency']), plot=float(x['plot_coherence']))
    mean = sum(scores.values()) / 4
    below = sum(v < mean for v in means_sorted) / len(means_sorted)
    return dict(
        id=s['id'], title=s['title'], theme=s['theme'], tag=tag, prompt_id=x['prompt_id'],
        prompt=tokenize(enc, x['prompt'], allowed), story=tokenize(enc, x['completion'], allowed),
        model=m, sample=int(x['seed']), scores=scores, age=age, beats=round(below * 100, 1),
        avg=avg.get(condition_of(x) if 'cohort' in x else m['condition'], {}),
        art=dict(src=f"img/{s['id']}.jpg", artist=artist, title=title, year=year, source=source,
                 w=img.width, h=img.height),
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', type=Path, required=True)
    ap.add_argument('--all', type=Path, required=True, help='judge_c9_all_stories.csv')
    ap.add_argument('--art', type=Path, required=True)
    args = ap.parse_args()
    enc = tiktoken.get_encoding('gpt2')  # GPT-Neo uses the GPT-2 BPE vocabulary
    allowed = set(json.loads((args.repo / 'key-results/p013_repro_fix/top10k_vocabulary.json').read_text())['allowed_ids'])
    rows, uniq, avg = load_all(args.all)
    means_sorted = sorted(float(r['mean_4']) for r in uniq)
    c9 = [x for x in json.loads((args.repo / 'key-results/p005_reproduction/judge_failure_examples.json').read_text())
          if x['task'] == 'c9']
    out = []
    for s in GOOD:
        out.append(story_record(s, rows[s['row']], 'good', enc, allowed, avg, args.art, means_sorted))
    for s in FAILURES:
        x = dict(c9[s['idx']])
        x['cohort'] = 'released' if x['model_key'].startswith('released') else 'ours'
        out.append(story_record(s, x, 'failure', enc, allowed, avg, args.art, means_sorted))
    meta = dict(total=len(uniq), low_share=round(sum(min(float(r[k]) for k in SCORES) <= 3 for r in uniq) / len(uniq) * 100, 1))
    (ROOT / 'data' / 'stories.json').write_text(json.dumps(dict(meta=meta, stories=out), ensure_ascii=False, separators=(',', ':')))
    print(len(out), 'stories;', meta, sum(len(s['story']) for s in out), 'story tokens')


if __name__ == '__main__':
    main()
