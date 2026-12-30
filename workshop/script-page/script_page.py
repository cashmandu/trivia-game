"""The page where somebody marks the lines of a script, and what comes of it.

  python3 workshop/script-page/script_page.py build lot-13 page.html
  python3 workshop/script-page/script_page.py text lot-13 docs/story/mission-1/carter-script.md
  python3 workshop/script-page/script_page.py columns lot-13 docs/story/mission-1/edit-the-lines.md
  python3 workshop/script-page/script_page.py marks lot-13 marks.jsonl
  python3 workshop/script-page/script_page.py game lot-13
  python3 workshop/script-page/script_page.py times lot-13 times.json

build   makes the page out of lot-13.txt and page.html
text    writes the same lines as a document to read on GitHub
columns the same for the document with two columns in which the others edit, once nobody
        has a change in it that isn't built
marks   takes out every line marked "Remove", and lists the lines marked
        "Needs editing" with their notes, for somebody to write
game    lists every spoken line that the game and lot-13.txt don't have in common.
        Leaves out what stands after "% draft", because it isn't built yet
times   measures: takes what `node workshop/tools/quiet.mjs lot-13 --save times.json` found,
        and writes into lot-13-times.json how long each line and action really takes in the
        game. A line that is new since then counts by its words

How lot-13.txt is written, one thing on each line:

  = s3 | name | seconds it may take | why so many | q2     a stretch, and the question before it
  - name                                                   a scene in it
  ~ name                                                   the same, but it counts toward no length
  ? q3 | short name | the question | a note                a question
  & anything                                               what is said whatever the answer is
  + wrong | A. an answer | his mood                        what comes of an answer: right, wrong, timeout, death or after
  @ 2.5 what happens                                       an action, and about how many seconds it takes until it is measured
  Carter: (whispers) what he says                          a spoken line
  % draft                                                  what follows isn't in the game yet, until "% game"
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORDS_A_SECOND = 2.9  # as in engine/beats.js, for a line without a recording


def seconds(line):
    return round(max(1.1, len(line.split()) / WORDS_A_SECOND) + 0.25, 1)


def parts(line):
    """The words, and apart from them what stands in brackets."""
    return [[a, 1 if a.startswith('(') else 0] for a in re.split(r'(\([^)]*\) ?)', line) if a]


def read(name):
    """The stretches and questions of a script. Every line knows its place in the file."""
    pages, seen = [], {}
    measured = f'{HERE}/{name}-times.json'
    measured = json.load(open(measured, encoding='utf-8')) if os.path.exists(measured) else {}
    page = group = None
    place, draft = '', False

    def add(who, words, **more):
        # A mark belongs to the words and the place, so a line that is changed starts without one.
        key = 'l' + hashlib.sha1(f'{place}|{who}|{words}'.encode()).hexdigest()[:10]
        seen[key] = seen.get(key, 0) + 1
        key += '' if seen[key] == 1 else f'-{seen[key]}'
        if key in measured:
            more.update(s=measured[key], m=1)
        group.append(dict(id=key, who=who, n=n, text=words, draft=draft, **more))

    for n, raw in enumerate(open(f'{HERE}/{name}.txt', encoding='utf-8')):
        line = raw.rstrip('\n')
        if not line:
            continue
        kind, rest = line[0], line[2:]
        if kind == '%':
            draft = rest.strip() == 'draft'
            continue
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
            del line['n'], line['text'], line['draft']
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


# In lot-13.txt, one example stands for what the game fills in, different each time. These are the words for it in the document with both sides.
BLANKS = [('Noswaith dda, syr. Beth yw’ch enw chi?', '[greeting in a random language]'), ('Ljubljana, sure. Slovakia.', '[city], sure. [the country you said].'), ('Ljubljana', '[city]'),
          ('Answer A: Slovakia', 'Answer A: The first wrong country'), ('Answer B: Croatia', 'Answer B: The second wrong country'), ('Answer C: Latvia', 'Answer C: The third wrong country'),
          ('Answer D: Slovenia', 'Answer D: The right country'), ('Slovakia', '[first wrong country]'), ('Croatia', '[second wrong country]'), ('Latvia', '[third wrong country]'), ('Slovenia', '[country]')]


def columns(name, out):
    """The document in which others edit: the game's version left, theirs right. Both are the script afterwards."""
    old = open(out, encoding='utf-8').read()
    start = old.index('\n## 1. ') + 1
    for row in re.findall(r'^\| (.*?) \| (.*?) \|$', old[start:], re.M):
        if row[0] != row[1] and row != ('Original', 'Your version') and row != ('---', '---'):
            sys.exit(f'Somebody has changed a line there, so build that first: {row[1] or "(taken out) " + row[0]}')
    done = [old[:start].rstrip(), '']

    def write(title, lines):
        lines = [line for line in lines if not line['draft']]  # a draft isn't in the game
        if not lines:
            return
        done.extend([title, ''])
        done.extend(['| Original | Your version |', '| --- | --- |'])
        for line in lines:
            words = re.sub(r'^\((?!whispers)([^)]*)\)', r'{\1}', line['text'])
            cell = f"**{line['who'].upper()}:** {words}" if line['who'] else f'[{words}]'
            done.append(f'| {cell} | {cell} |')
        done.append('')

    for number, page in enumerate(read(name), 1):
        if all(line['draft'] for line in lines_of(page)):
            continue
        if 'q' in page:
            done.extend([f"## {number}. Question: {page['q']}", ''])
            write('### Whatever you answer', page.get('said') or [])
            for group in page['groups']:
                answer = re.match(r'([A-D])\. (.*)', group['t'])
                write(f"### Answer {answer[1]}: {answer[2]} ({'right' if group['kind'] == 'right' else 'wrong'})" if answer else f"### {group['t']}", group['lines'])
        else:
            done.extend([f"## {number}. {page['name']}", ''])
            for part, scene in enumerate(page['scenes'], 1):
                write(f"### {number}.{part} {scene['name']}", scene['lines'])
    text = '\n'.join(done[2:]).rstrip() + '\n'
    for example, blank in BLANKS:
        text = text.replace(example, blank)
    open(out, 'w', encoding='utf-8').write('\n'.join(done[:2]) + '\n' + text)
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


# Words that the game fills in stand in the script as one example.
EXAMPLES = [('{greeting.text}', 'Noswaith dda, syr. Beth yw’ch enw chi?'), ('{capital.city}', 'Ljubljana'), ('{capital.country}', 'Slovenia'), ('{capital.wrongA}', 'Slovakia'), ('{capital.wrongB}', 'Croatia'), ('{capital.wrongC}', 'Latvia')]


def scenario_of(name):
    return json.load(open(f'{ROOT}/scenarios/{name}/scenario.json', encoding='utf-8'))


def times(name, file):
    # From the beginning of each line to that of the next, as the game played it. It picks the first greeting.
    greeting = dict(EXAMPLES)['{greeting.text}']
    picked = scenario_of(name)['pools']['greeting'][0]['text']
    steps = {}
    for key, long in json.load(open(file, encoding='utf-8')).items():
        a, b = [greeting if side == picked else side for side in key.split(' > ')]
        steps[a, b] = long
    where = f'{HERE}/{name}-times.json'
    if os.path.exists(where):
        os.remove(where)  # so that what is read now are the lengths by words
    pages, found, unknown = read(name), {}, []

    def own(line):
        return 0 if line.startswith('(') and line.endswith(')') else seconds(line)

    def quiet(before, after):
        """Seconds without a word between two lines. before: None for whatever the game says first."""
        for next_one in after:
            ways = [(steps[a, b] - own(a), a) for a, b in steps if b == next_one and (before is None or a == before)]
            ways = [way for way in ways if way[1] == '(answer)'] or ways
            if ways:
                return max(0, min(ways)[0])

    def measure(before, lines, after, late=0):
        """before: what is said before these lines. after: what may be said next. late: how much of the quiet at the end is not theirs."""
        last, waits = None, []
        for line in [*lines, None]:
            if line and not line['who']:
                waits.append(line)
                continue
            rest = quiet(last['text'] if last else before, [line['text']] if line else after)
            if rest is None:
                unknown.append(f"{last['text'] if last else before} > {line['text'] if line else after[0]}")
            else:
                rest = max(0, rest - (0 if line else late))
                share = sum(wait['s'] for wait in waits)
                for wait in waits:
                    found[wait['id']] = round(rest * (wait['s'] / share if share else 1 / len(waits)), 1)
                if last:
                    found[last['id']] = round(own(last['text']) + (0 if waits else rest), 1)
            last, waits = line, []

    before = '(start)'
    for i, page in enumerate(pages):
        coming = next((line['text'] for line in lines_of(pages[i + 1]) if line['who']), None) if i + 1 < len(pages) else None
        if 'scenes' in page:
            measure(before, [line for scene in page['scenes'] for line in scene['lines']], ['(question)', '(end)'])
            continue
        groups = {group['kind']: group['lines'] for group in page['groups']}
        before = [line['text'] for line in groups['right'] if line['who']][-1]
        # The next stretch may begin with an action, and that quiet counts there.
        late = 0 if next(lines_of(pages[i + 1]))['who'] else quiet(before, [coming]) or 0
        if page.get('said'):
            measure(None, page['said'], [line['text'] for group in page['groups'] for line in group['lines'] if line['who']])
        after = next((line['text'] for line in groups.get('after', []) if line['who']), None)
        silent = 'after' in groups and not after  # only something that happens, so all of the quiet is its own
        for group in page['groups']:
            if group['kind'] == 'after':
                ends = [[line['text'] for line in one['lines'] if line['who']][-1] for one in page['groups'] if one['kind'] == 'wrong']
                measure(ends[0] if silent else None, group['lines'], [coming], late)
            elif group['kind'] == 'death':
                measure(None, group['lines'], ['(end)'])
            elif group['kind'] == 'right' or not after:
                measure(None, group['lines'], [coming], 99 if silent and group['kind'] != 'right' else late)
            else:
                measure(None, group['lines'], [after])
    json.dump(found, open(where, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    print(f'{len(found)} of {sum(1 for page in pages for _ in lines_of(page))} lines and actions are measured')
    for step in unknown:
        print('never played:', step)


def game(name):
    scenario = scenario_of(name)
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
    def filled(line):
        for word, example in EXAMPLES:
            line = line.replace(word, example)
        return line

    played = {filled(line) for line in said}
    lines = [line for page in read(name) for line in lines_of(page) if line['who']]
    written = {line['text'] for line in lines if not line['draft']}
    for line in sorted(written - played):
        print('only in the script:', line)
    for line in sorted(played - written):
        print('only in the game:  ', line)
    print(f'{len(written & played)} lines are the same in both')
    print(f"{sum(line['draft'] for line in lines)} lines are a draft and not looked for")


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or ['help']
    tools = dict(build=build, text=text, marks=marks, game=game, times=times, columns=columns)
    tools[what](*rest) if what in tools else print(__doc__)
