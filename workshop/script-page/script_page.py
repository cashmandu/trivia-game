"""The page where somebody marks the lines of a script, and what comes of it.

  python3 workshop/script-page/script_page.py build lot-13 page.html
  python3 workshop/script-page/script_page.py text lot-13 docs/story/mission-1/carter-script.md
  python3 workshop/script-page/script_page.py marks lot-13 marks.jsonl
  python3 workshop/script-page/script_page.py game lot-13

build   makes the page out of lot-13.txt and page.html
text    writes the same lines as a document to read on GitHub
marks   takes out every line marked "Remove", and lists the lines marked
        "Needs editing" with their notes, for somebody to write
game    lists every spoken line that the game and lot-13.txt don't have in common

How lot-13.txt is written, one thing on each line:

  = s3 | name | seconds it may take | why so many | q2     a stretch, and the question before it
  - name                                                   a scene in it
  ~ name                                                   the same, but it counts toward no length
  ? q3 | short name | the question | a note                a question
  & anything                                               what is said whatever the answer is
  + wrong | A. an answer | his mood                        what comes of an answer: right, wrong, timeout, death or after
  @ 2.5 what happens                                       an action, and about how many seconds it takes
  Carter: (whispers) what he says                          a spoken line
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORDS_A_SECOND = 2.9  # as in engine/beats.js, for a line without a recording


def seconds(line):
    words = len(re.sub(r'\([^)]*\)', '', line).split())
    return round(max(1.1, words / WORDS_A_SECOND) + 0.25, 1)


def parts(line):
    """The words, and apart from them what stands in brackets."""
    return [[a, 1 if a.startswith('(') else 0] for a in re.split(r'(\([^)]*\) ?)', line) if a]


def read(name):
    """The stretches and questions of a script. Every line knows its place in the file."""
    pages, seen = [], {}
    page = group = None
    place = ''

    def add(who, words, **more):
        # A mark belongs to the words and the place, so a line that is changed starts without one.
        key = 'l' + hashlib.sha1(f'{place}|{who}|{words}'.encode()).hexdigest()[:10]
        seen[key] = seen.get(key, 0) + 1
        group.append(dict(id=key + ('' if seen[key] == 1 else f'-{seen[key]}'), who=who, n=n, text=words, **more))

    for n, raw in enumerate(open(f'{HERE}/{name}.txt', encoding='utf-8')):
        line = raw.rstrip('\n')
        if not line:
            continue
        kind, rest = line[0], line[2:]
        cells = [cell.strip() for cell in rest.split('|')] + [''] * 5
        if line[1:2] != ' ' or kind not in '=-~?&+@':
            who, words = line.split(': ', 1)
            add(who, words, t=parts(words), s=seconds(words))
        elif kind == '=':
            page = dict(id=cells[0], name=cells[1], scenes=[])
            if cells[2]:
                page['should'] = int(cells[2])
            if cells[3]:
                page['why'] = cells[3]
            if cells[4]:
                page['right'] = cells[4]
            pages.append(page)
            place = cells[0]
        elif kind in '-~':
            page['scenes'].append(dict(name=rest, lines=[], **(dict(free=1) if kind == '~' else {})))
            group = page['scenes'][-1]['lines']
        elif kind == '?':
            page = dict(id=cells[0], short=cells[1], q=cells[2], note=cells[3], groups=[])
            pages.append(page)
        elif kind == '&':
            page['said'] = group = []
            place = f"{page['id']} always"
        elif kind == '+':
            page['groups'].append(dict(kind=cells[0], t=cells[1], mood=cells[2], lines=[]))
            group = page['groups'][-1]['lines']
            place = f"{page['id']} {cells[1]}"
        elif kind == '@':
            time, words = rest.split(' ', 1)
            add('', words, t=[[words, 1]], s=float(time), act=1)
    return pages


def lines_of(page):
    for scene in page.get('scenes', []):
        yield from scene['lines']
    yield from page.get('said', [])
    for group in page.get('groups', []):
        yield from group['lines']


def build(name, out):
    pages = read(name)
    for page in pages:
        for line in lines_of(page):
            del line['n'], line['text']
    data = json.dumps(pages, ensure_ascii=False).replace('<', '\\u003c')
    page = open(f'{HERE}/page.html', encoding='utf-8').read()
    assert page.count('__DATA__') == 1
    open(out, 'w', encoding='utf-8').write(page.replace('__DATA__', data))
    print(f'{out}: {sum(1 for page in pages for _ in lines_of(page))} lines')


def text(name, out):
    note = open(f'{HERE}/{name}.md', encoding='utf-8').read().rstrip()
    done = [note, '']

    def write(lines):
        for line in lines:
            words = re.sub(r'^\(([^)]*)\) ?', r'*(\1)* ', line['text'])
            done.extend([f"**{line['who']}:** {words}" if line['who'] else f'*{words}*', ''])

    for number, page in enumerate(read(name), 1):  # the same numbers as on the page
        if 'q' in page:
            done.extend([f"## {number}. Question: {page['q']}", ''])
            if page['note']:
                done.extend([page['note'], ''])
            if page.get('said'):
                done.extend(['**Whatever you answer**', ''])
                write(page['said'])
            for group in page['groups']:
                right = ' (the right answer)' if group['kind'] == 'right' else ''
                mood = f" · *{group['mood']}*" if group['mood'] else ''
                done.extend([f"### {group['t']}{right}{mood}", ''])
                write(group['lines'])
        else:
            done.extend([f"## {number}. {page['name']}", ''])
            for part, scene in enumerate(page['scenes'], 1):
                done.extend([f"### {number}.{part} {scene['name']}", ''])
                write(scene['lines'])
    open(out, 'w', encoding='utf-8').write('\n'.join(done).rstrip() + '\n')
    print(f'{out} is ready')


def marks(name, file):
    """Marks as the page keeps them: one JSON object a line, with "id" and "data"."""
    found = {}
    for row in open(file, encoding='utf-8'):
        if row.startswith('{'):
            mark = json.loads(row)
            found[mark['id']] = mark['data']
    here = {line['id']: line for page in read(name) for line in lines_of(page)}
    gone = {here[k]['n'] for k, mark in found.items() if k in here and mark['state'] == 'gone'}
    for k, mark in found.items():
        if k in here and mark['state'] == 'edit':
            line = here[k]
            print(f"line {line['n'] + 1 - sum(1 for n in gone if n < line['n'])}, {mark.get('where', '')}\n  {line['who'] or 'action'}: {line['text']}\n  note: {mark.get('note') or 'none, so write a better one'}")
    path = f'{HERE}/{name}.txt'
    kept = [row for n, row in enumerate(open(path, encoding='utf-8')) if n not in gone]
    open(path, 'w', encoding='utf-8').writelines(kept)
    print(f"{len(gone)} lines taken out, {sum(1 for k, m in found.items() if k in here and m['state'] == 'edit')} to write, {len(set(found) - set(here))} marks belong to lines that are not here any more")


def game(name):
    scenario = json.load(open(f'{ROOT}/scenarios/{name}/scenario.json', encoding='utf-8'))
    said = {}

    def walk(part):
        if isinstance(part, list):
            for each in part:
                walk(each)
        elif isinstance(part, dict):
            if 'line' in part:
                said.setdefault(part['line'], part['speaker'])
            else:
                for each in part.values():
                    walk(each)

    walk([scene.get('beats', []) for scene in scenario['scenes'].values()])
    # Words that the game fills in stand in the script as one example.
    examples = [('{greeting.text}', 'Noswaith dda, syr. Beth yw’ch enw chi?'), ('{capital.city}', 'Ljubljana'), ('{capital.country}', 'Slovenia'), ('{capital.wrongA}', 'Slovakia'), ('{capital.wrongB}', 'Croatia'), ('{capital.wrongC}', 'Latvia')]

    def filled(line):
        for word, example in examples:
            line = line.replace(word, example)
        return line

    played = {filled(line) for line in said}
    written = {line['text'] for page in read(name) for line in lines_of(page) if line['who']}
    for line in sorted(written - played):
        print('only in the script:', line)
    for line in sorted(played - written):
        print('only in the game:  ', line)
    print(f'{len(written & played)} lines are the same in both')


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or ['help']
    tools = dict(build=build, text=text, marks=marks, game=game)
    tools[what](*rest) if what in tools else print(__doc__)
