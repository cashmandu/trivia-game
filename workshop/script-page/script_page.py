"""The page where somebody marks the lines of a script, and what comes of it.

  python3 workshop/script-page/script_page.py marks lot-13 marks.jsonl
  python3 workshop/script-page/script_page.py make lot-13
  python3 workshop/script-page/script_page.py times lot-13 times.json

marks   puts marks into lot-13.txt. Takes out every line marked "Remove", writes down
        everything new where it belongs, and lists the lines marked "Needs editing"
        with their notes, for somebody to write
make    makes the page out of lot-13.txt and page.html, and the document with the same
        lines to read on GitHub. Always after a change, and after a merge
times   measures: takes what `node workshop/tools/quiet.mjs lot-13 --save times.json` found,
        and writes into lot-13-times.json how long each line and action really takes in the
        game. A line that is new since then counts by its words

What the game says and this doesn't, or the other way round: node workshop/tools/lines.mjs lot-13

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
PAGES = {'lot-13': 'docs/story/mission-1'}  # where a script's page and document go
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
            page['scenes'].append(dict(name=rest, lines=[], n=n, **(dict(free=1) if kind == '~' else {})))
            group = page['scenes'][-1]['lines']
        elif kind == '?':
            page = dict(id=cells[0], short=cells[1], q=cells[2], note=cells[3], groups=[])
            pages.append(page)
        elif kind == '&':
            page['said'] = group = []
            page['n'] = n
            place = f"{page['id']} always"
        elif kind == '+':
            page['groups'].append(dict(kind=cells[0], t=cells[1], mood=cells[2], lines=[], n=n))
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


def heads(page):
    """Where a scene or an answer begins, by the names the page has for them, and in which line of the file."""
    for i, part in enumerate(page.get('scenes') or page['groups']):
        yield f"{page['id']}-{i}", part['n']
    if 'said' in page:
        yield f"{page['id']}-said", page['n']


def done_file(name):
    return f'{HERE}/{name}-done.json'


def done_marks(name):
    return json.load(open(done_file(name), encoding='utf-8')) if os.path.exists(done_file(name)) else []


def about(name):
    """What stands at the top of the document, and the part of it that the page shows too."""
    note = open(f'{HERE}/{name}.md', encoding='utf-8').read().rstrip()
    return note, re.search(r'<!-- also on the page -->\n(.*?)\n<!-- until here -->', note, re.S)[1]


def make(name):
    folder = PAGES[name]
    page_of(name, f'{ROOT}/{folder}/edit-the-script.html')
    text(name, f'{ROOT}/{folder}/carter-script.md')


def page_of(name, out):
    pages = read(name)
    for page in pages:
        page.pop('n', None)
        for part in page.get('scenes', []) + page.get('groups', []):
            del part['n']
        for line in lines_of(page):
            del line['n'], line['text'], line['draft']
    data = json.dumps(dict(name=name, pages=pages, done=done_marks(name)), ensure_ascii=False).replace('<', '\\u003c')
    page = open(f'{HERE}/page.html', encoding='utf-8').read()
    note = about(name)[1].replace('&', '&amp;').replace('<', '&lt;').replace('\n', ' ')
    for word, value in ('__NOTE__', note), ('__DATA__', data):
        assert page.count(word) == 1
        page = page.replace(word, value)
    open(out, 'w', encoding='utf-8').write(page)
    print(f'{os.path.relpath(out, ROOT)}: {sum(1 for page in pages for _ in lines_of(page))} lines')


def text(name, out):
    note = re.sub(r'<!-- .*? -->\n', '', about(name)[0])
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
    print(f'{os.path.relpath(out, ROOT)} is ready')


def marks(name, file):
    """Marks as the page keeps them: one JSON object a line, with "id" and "data". Other lines don't count."""
    found = {}
    for row in open(file, encoding='utf-8'):
        if row.strip().startswith('{'):
            mark = json.loads(row)
            found[mark['id']] = mark['data']
    finished = done_marks(name)
    pages = read(name)
    here = {line['id']: line for page in pages for line in lines_of(page)}
    place = {**{key: n for page in pages for key, n in heads(page)}, **{key: line['n'] for key, line in here.items()}}
    gone = {here[k]['n'] for k, mark in found.items() if k in here and mark['state'] == 'gone'}
    new = {k: mark for k, mark in found.items() if mark['state'] == 'new' and k not in finished}

    def below(key):
        """What was put under this, the newest first, each with what was put under it in turn."""
        for k in sorted((k for k in new if new[k]['after'] == key), key=lambda k: new[k]['at'], reverse=True):
            yield k
            yield from below(k)

    inserted, homeless = {}, []
    for key in dict.fromkeys(mark['after'] for mark in new.values()):
        if key in new:
            continue
        if key in place:
            inserted[place[key]] = list(below(key))
        else:
            homeless.extend(below(key))
    path = f'{HERE}/{name}.txt'
    script, at = [], {}
    for n, row in enumerate(open(path, encoding='utf-8')):
        if n not in gone:
            script.append(row)
        at[n] = len(script)
        for k in inserted.get(n, []):
            mark = new[k]
            words = ' '.join(mark['line'].split())
            script.append(f"@ {mark['seconds']:g} {words}\n" if mark['kind'] == 'act' else f"{mark['who']}: {words}\n")
            print(f"line {len(script)}, new, {mark['where']}\n  {script[-1].strip()}")
    open(path, 'w', encoding='utf-8').writelines(script)
    if new:  # so that nobody's page shows them as new once more
        json.dump([*finished, *new], open(done_file(name), 'w', encoding='utf-8'), indent=0)
    for k in homeless:
        mark = new[k]
        print(f"new, but the line it stood under is gone, so find its place: {mark['where']}, after “{mark['follows']}”\n  {mark['who'] or 'action'}: {mark['line']}")
    edits = [k for k, mark in found.items() if k in here and mark['state'] == 'edit']
    for k in edits:
        print(f"line {at[here[k]['n']]}, {found[k].get('where', '')}\n  {here[k]['who'] or 'action'}: {here[k]['text']}\n  note: {found[k].get('note') or 'none, so write a better one'}")
    old = [k for k, mark in found.items() if k not in here and k not in new]
    print(f"{len(gone)} lines taken out, {sum(map(len, inserted.values()))} new, {len(edits)} to write, {len(homeless)} to find a place for. {len(old)} marks were done before")


# Words that the game fills in stand in the script as one example.
GREETING = 'Noswaith dda, syr. Beth yw’ch enw chi?'


def times(name, file):
    # From the beginning of each line to that of the next, as the game played it. It picks the first greeting.
    picked = json.load(open(f'{ROOT}/scenarios/{name}/scenario.json', encoding='utf-8'))['pools']['greeting'][0]['text']
    steps = {}
    for key, long in json.load(open(file, encoding='utf-8')).items():
        a, b = [GREETING if side == picked else side for side in key.split(' > ')]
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


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or ['help']
    tools = dict(make=make, marks=marks, times=times)
    tools[what](*rest) if what in tools else print(__doc__)
