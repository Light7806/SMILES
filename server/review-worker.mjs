import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

let worker;
let queue = Promise.resolve();
let idleTimer;

function request(reactants, products) {
  clearTimeout(idleTimer);
  if (!worker) {
    const script = fileURLToPath(new URL('../chemistry_service.py', import.meta.url));
    worker = spawn(process.env.PYTHON_BIN || 'python', [script], {
      windowsHide:true, stdio:['pipe','pipe','ignore'], env:{...process.env,PYTHONIOENCODING:'utf-8'}
    });
    worker.lines = createInterface({input:worker.stdout});
    const child = worker;
    child.on('close', () => { if (worker === child) worker = undefined; });
    child.stdin.on('error', () => {});
  }
  const child = worker;
  return new Promise((resolve,reject) => {
    const timeout = setTimeout(fail, 12000);
    function cleanup() {
      clearTimeout(timeout);
      child.lines.off('line',receive);
      child.off('error',fail);
      child.off('close',fail);
    }
    function fail() {
      cleanup();
      if (worker === child) worker = undefined;
      child.kill();
      reject(Error('ChemPy review unavailable'));
    }
    function receive(line) {
      try {
        const report = JSON.parse(line);
        cleanup();
        idleTimer = setTimeout(() => {
          if (worker === child) worker = undefined;
          child.stdin.end();
        }, 60000);
        idleTimer.unref();
        resolve(report);
      } catch { fail(); }
    }
    child.once('error',fail);
    child.once('close',fail);
    child.lines.once('line',receive);
    child.stdin.write(JSON.stringify({operation:'review',reactants,products})+'\n');
  });
}

export function reviewWithChemPy(reactants,products) {
  const result = queue.then(() => request(reactants,products));
  queue = result.catch(() => {});
  return result;
}
