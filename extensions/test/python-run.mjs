// Runs lesson programs in real Python (Pyodide in Node), the way the Python Lab does:
// input() answers come from a list (and are echoed after the question, as in the Lab),
// plt.show() counts charts, files are written into Python's folder first.
// Packages (pandas, matplotlib…) come from PYODIDE_PACKAGES if set (e.g. BlockML's
// public/pyodide), else they are downloaded once into node_modules/.pyodide-cache.
import path from 'node:path';
import { loadPyodide } from 'pyodide';

let py = null;
export async function python() {
  if (py) return py;
  py = await loadPyodide({ indexURL: path.resolve('node_modules/pyodide') + path.sep, packageCacheDir: process.env.PYODIDE_PACKAGES || path.resolve('node_modules/.pyodide-cache') });
  await py.loadPackage(['pandas', 'matplotlib', 'numpy']);
  py.runPython(`
import os, builtins, warnings
os.environ['MPLBACKEND'] = 'Agg'
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
warnings.filterwarnings('ignore', category=DeprecationWarning)
warnings.filterwarnings('ignore', category=FutureWarning)
_charts = [0]
def _show(*a, **k):
    _charts[0] += len(plt.get_fignums())
    plt.close('all')
plt.show = _show
`);
  return py;
}

/** → { out, error: null | { type, message }, charts } */
export async function runLesson(code, { inputs = [], files = {}, setup = '', fresh = true } = {}) {
  const p = await python();
  await p.loadPackagesFromImports(code, { messageCallback: () => {} }); // e.g. scikit-learn
  let out = '';
  p.setStdout({ batched: (s) => { out += s + '\n'; } });
  p.setStderr({ batched: (s) => { out += s + '\n'; } });
  const home = '/home/pyodide';
  if (fresh) for (const name of p.FS.readdir(home)) if (!['.', '..'].includes(name) && p.FS.isFile(p.FS.stat(`${home}/${name}`).mode)) p.FS.unlink(`${home}/${name}`);
  for (const [name, text] of Object.entries(files)) p.FS.writeFile(`${home}/${name}`, text);
  p.FS.chdir(home);
  p.globals.set('_answers', p.toPy([...inputs]));
  p.runPython(`
import builtins, random
random.randint = random._inst.randint  # a lesson's setup may have replaced it
random.seed(1)
_charts[0] = 0
def _input(prompt=''):
    if not _answers:
        raise EOFError('the program asked for more input than the test gives')
    a = _answers.pop(0)
    print(str(prompt) + a)
    return a
builtins.input = _input
`);
  let error = null;
  const globals = p.toPy({ __name__: '__main__' });
  try {
    if (setup) p.runPython(setup, { globals });
    p.runPython(code, { globals, filename: 'main.py' });
  } catch (err) {
    // The error line is the last "SomethingError: …" line (a message may run over several lines).
    const lines = String(err.message).trim().split('\n').filter(Boolean);
    const at = lines.findLastIndex((l) => /^[A-Za-z_][\w.]*(Error|Exception|Exit|Interrupt)\b/.test(l));
    const last = at >= 0 ? lines.slice(at).join('\n') : lines.at(-1);
    const m = last.match(/^([A-Za-z_][\w.]*)(?::\s*([\s\S]*))?$/);
    error = { type: m ? m[1] : 'Error', message: m ? m[2] || '' : last };
  } finally {
    globals.destroy();
  }
  const charts = p.runPython('_charts[0]');
  return { out, error, charts };
}
