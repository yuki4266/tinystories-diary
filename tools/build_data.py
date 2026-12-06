"""Build data/stories.json and the resized artwork from the project repository.

Run from the site root with a Python that has tiktoken and Pillow:
    python tools/build_data.py --repo ../ece661-tinystories --art /path/to/raw/art

Stories are judged C9 continuations saved in
key-results/p005_reproduction/judge_failure_examples.json. Scores are the
dual-judge values stored there; nothing is re-scored here.
"""

import argparse
import json
from pathlib import Path

import tiktoken
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

ARCH = {
    'ref': ('8 layers × 256 wide', '19.70M params', 'reference'),
    'deep_narrow': ('14 layers × 224 wide', '20.18M params', 'deep & narrow'),
    'shallow_wide': ('4 layers × 304 wide', '20.35M params', 'shallow & wide'),
}
DATA = {
    'full': ('Full TinyStories', 'every story, 461M tokens'),
    'topk': ('Common words only', 'only stories whose every token is in the 5,598 most frequent'),
    'rand': ('Matched random half', 'a random subset the same size as common-only'),
}
RELEASED = {
    'released_28m': ('TinyStories-28M', 'released by the paper authors'),
    'released_33m': ('TinyStories-33M', 'released by the paper authors'),
    'released_2layers_33m': ('TinyStories-2Layers-33M', 'released by the paper authors'),
    'released_1layer_21m': ('TinyStories-1Layer-21M', 'released by the paper authors'),
}

# idx = position among the C9 rows of judge_failure_examples.json
STORIES = [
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


def model_info(key):
    if key in RELEASED:
        name, note = RELEASED[key]
        return dict(kind='released', name=name, arch=note, params='', data='Full TinyStories',
                    data_note='trained by Eldan & Li (2023)', seed='', condition=key)
    # exp-20261109-ref-s661, exp-20261110-deep_narrow-topk-s664, ...
    body = key.split('-', 2)[2]
    seed = body.rsplit('-s', 1)[1]
    cond = body.rsplit('-s', 1)[0]
    arch_key, _, data_key = cond.partition('-')
    data_key = data_key or 'full'
    arch, params, nick = ARCH[arch_key]
    data, note = DATA[data_key]
    return dict(kind='ours', name=f'Our {nick} model', arch=arch, params=params, data=data,
                data_note=note, seed=seed, condition=cond)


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


def means(repo):
    rows = {}
    for rel in ('key-results/p007_vocab_filtering/condition_summary.csv',
                'key-results/p005_reproduction/c9_dimension_means.csv'):
        lines = (repo / rel).read_text().splitlines()
        head = lines[0].split(',')
        for line in lines[1:]:
            cells = dict(zip(head, line.split(',')))
            metric = cells.get('metric')
            if not metric or not metric.startswith('c9/all/all/'):
                continue
            if cells.get('seed'):  # per-seed rows; the condition mean comes from condition_summary
                continue
            value = cells.get('mean') or cells.get('value')
            rows.setdefault(cells['condition'], {}).setdefault(metric.rsplit('/', 1)[1], round(float(value), 2))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', type=Path, required=True)
    ap.add_argument('--art', type=Path, required=True)
    args = ap.parse_args()
    enc = tiktoken.get_encoding('gpt2')  # GPT-Neo uses the GPT-2 BPE vocabulary
    allowed = set(json.loads((args.repo / 'key-results/p013_repro_fix/top10k_vocabulary.json').read_text())['allowed_ids'])
    c9 = [x for x in json.loads((args.repo / 'key-results/p005_reproduction/judge_failure_examples.json').read_text())
          if x['task'] == 'c9']
    avg = means(args.repo)
    out = []
    for s in STORIES:
        x = c9[s['idx']]
        m = model_info(x['model_key'])
        file, artist, title, year, source = s['art']
        img = Image.open(args.art / file).convert('RGB')
        img.thumbnail((1100, 1500))
        img.save(ROOT / 'img' / f"{s['id']}.jpg", quality=80, optimize=True, progressive=True)
        age = x['age_group'] if isinstance(x['age_group'], list) else [x['age_group']]
        out.append(dict(
            id=s['id'], title=s['title'], theme=s['theme'], prompt_id=x['prompt_id'],
            prompt=tokenize(enc, x['prompt'], allowed), story=tokenize(enc, x['completion'], allowed),
            model=m, sample=x['seed'],
            scores=dict(grammar=float(x['grammar']), creativity=float(x['creativity']),
                        consistency=float(x['consistency']), plot=float(x['plot_coherence'])),
            resolution=x['resolution'], age=age,
            avg={k.replace('plot_coherence', 'plot'): v for k, v in avg.get(m['condition'], {}).items()},
            art=dict(src=f"img/{s['id']}.jpg", artist=artist, title=title, year=year, source=source,
                     w=img.width, h=img.height),
        ))
    (ROOT / 'data' / 'stories.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(len(out), 'stories;', sum(len(s['story']) for s in out), 'story tokens')


if __name__ == '__main__':
    main()
