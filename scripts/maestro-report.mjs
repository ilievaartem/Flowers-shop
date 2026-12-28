// Turns the debug output of a failed Maestro run into GitHub annotations: the step that
// failed, why, and what was on the screen. Annotations are readable without the full log.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [root = 'maestro-results/debug', log = 'maestro-results/maestro.log'] = process.argv.slice(2);

/** Every visible label in Maestro's saved view tree, top to bottom. */
function labels(node, found = []) {
  if (Array.isArray(node)) node.forEach((child) => labels(child, found));
  else if (node && typeof node === 'object') {
    const { text, accessibilityText, value, bounds } = node.attributes ?? node;
    const label = text || accessibilityText || value;
    if (typeof label === 'string' && label && bounds) found.push(`${label} ${bounds}`);
    Object.values(node).forEach((child) => labels(child, found));
  }
  return [...new Set(found)];
}

const describe = ({ command }) => JSON.stringify(command).slice(0, 200);

/** Annotations are single-line, so line breaks and percent signs are escaped. */
const annotate = (title, lines) =>
  console.log(
    `::error title=${title}::${lines.join('\n').replace(/%/g, '%25').replace(/\n/g, '%0A')}`,
  );

let reported = 0;
const files = existsSync(root)
  ? readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) =>
      /commands.*\.json$/.test(f),
    )
  : [];

for (const file of files) {
  const steps = JSON.parse(readFileSync(join(root, file), 'utf8'));
  const failed = steps.filter(
    ({ command, metadata }) =>
      metadata?.status === 'FAILED' &&
      !Object.values(command).some((details) => details?.optional === true),
  );
  // A crash of the driver leaves no failed step, only an unfinished one.
  const last = failed.at(-1) ?? steps.findLast(({ metadata }) => metadata?.status !== 'COMPLETED');
  if (!last) continue;
  reported += 1;

  const lines = [
    `Step: ${describe(last)}`,
    `Status: ${last.metadata.status} after ${last.metadata.duration ?? '?'} ms`,
    `Reason: ${last.metadata.error?.message ?? JSON.stringify(last.metadata.error ?? null)}`,
    'Steps before it:',
    ...steps
      .slice(Math.max(0, steps.indexOf(last) - 6), steps.indexOf(last))
      .map((step) => `  ${step.metadata.status} ${step.metadata.duration} ms ${describe(step)}`),
  ];
  const tree = last.metadata.artifacts?.find(({ type }) => type === 'SCREEN_HIERARCHY');
  const treeFile = tree && join(root, dirname(file), tree.path);
  if (treeFile && existsSync(treeFile)) {
    lines.push('On screen:', ...labels(JSON.parse(readFileSync(treeFile, 'utf8'))).slice(0, 60));
  }
  annotate(`Maestro ${file}`, lines);
}

// Maestro stopped before any step, for example because its driver did not start.
if (!reported) {
  const output = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').slice(-40) : [];
  annotate('Maestro ran no step', output.length ? output : ['It left no output.']);
}
