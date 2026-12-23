import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const { BEFORE_SHA, VERSION_SHA } = process.env;

/** Reads Git metadata from the checked-out release. */
function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

/** Confirms that existing release tags identify the commit containing the package versions. */
function verifyReleaseTags(refs) {
  for (const ref of refs) {
    const commit = git('rev-list', '-n1', ref, '--').trim();
    if (commit !== VERSION_SHA) {
      throw new Error(`Release tag ${ref} points to ${commit}, expected ${VERSION_SHA}.`);
    }
  }
}

/** Reads the expected release refs currently present in the checkout. */
function readTags(refs) {
  return new Set(git('for-each-ref', '--format=%(refname)', '--', ...refs).trim().split(/\r?\n/));
}

/** Recreates a missing tag when a previous run published the package before pushing its tag. */
function recoverReleaseTags(packages, existingRefs) {
  for (const [name, { version }] of packages) {
    const tag = `${name}@${version}`;
    if (existingRefs.has(`refs/tags/${tag}`)) continue;

    const publishedVersion = execFileSync('npm', ['view', tag, 'version', '--json'], { encoding: 'utf8' });
    if (JSON.parse(publishedVersion) !== version) {
      throw new Error(`Could not verify ${tag} on npm.`);
    }
    git('tag', '-m', tag, tag, VERSION_SHA);
  }
}

/** Finds public package version changes in the Changesets commit. */
function getVersionChanges() {
  const manifests = git(
    'diff', '--no-renames', '--name-only', '--diff-filter=M', '-z',
    BEFORE_SHA, VERSION_SHA, '--', ':(glob)packages/*/package.json',
  );
  const packages = new Map();
  for (const path of manifests.split('\0').filter(Boolean)) {
    const previous = JSON.parse(git('show', `${BEFORE_SHA}:${path}`));
    const current = JSON.parse(git('show', `${VERSION_SHA}:${path}`));
    if (!current.private && current.name === previous.name && current.version && current.version !== previous.version) {
      packages.set(current.name, { version: current.version, directory: dirname(path) });
    }
  }
  return packages;
}

/** Removes the staging directory created under the system temporary directory. */
function removeReleaseDirectory(releaseDir, tempRoot) {
  const resolvedDir = realpathSync(releaseDir);
  if (resolvedDir !== releaseDir || dirname(resolvedDir) !== tempRoot) {
    throw new Error('Unexpected Changesets temporary directory path.');
  }
  rmSync(resolvedDir, { recursive: true });
}

/** Publishes only the matching entries while preserving the order of the Changesets release groups. */
function publishPackages(packages) {
  const tempRoot = realpathSync(tmpdir());
  const releaseDir = mkdtempSync(join(tempRoot, 'pixi-reactive-release-'));
  try {
    const planPath = join(releaseDir, 'publish-plan.json');
    const packDir = join(releaseDir, 'packed');
    execFileSync('pnpm', ['exec', 'changeset', 'publish-plan', '--output', planPath], { stdio: 'inherit' });
    const plan = JSON.parse(readFileSync(planPath, 'utf8'));
    if (plan?.version !== 1 || !Array.isArray(plan.plan) || !plan.plan.every(Array.isArray)) {
      throw new Error('Expected a Changesets version 1 publish plan with release groups.');
    }

    const matchingPlan = plan.plan
      .map(/** Keeps only versions introduced by the version commit. */ (group) => group.filter(
        /** Checks the package name and version against the manifest diff. */
        ({ name, version }) => packages.get(name)?.version === version,
      ))
      .filter(/** Drops groups with no matching packages. */ (group) => group.length > 0);
    if (matchingPlan.length === 0) return;

    writeFileSync(planPath, JSON.stringify({ ...plan, plan: matchingPlan }));
    execFileSync('pnpm', ['exec', 'changeset', 'pack', '--from-publish-plan', planPath, '--out-dir', packDir], { stdio: 'inherit' });
    execFileSync('pnpm', ['exec', 'changeset', 'publish', '--from-pack-dir', packDir], { stdio: 'inherit' });
  } finally {
    removeReleaseDirectory(releaseDir, tempRoot);
  }
}

/** Creates the GitHub release from the package changelog and allows an existing release to be reused. */
function createGitHubRelease(tag, { version, directory }) {
  const release = spawnSync('gh', ['release', 'view', tag], { encoding: 'utf8' });
  if (release.status === 0) return;
  if (release.error || !/release not found/i.test(release.stderr)) {
    throw new Error(`Could not check the GitHub release for ${tag}. ${release.error?.message ?? release.stderr}`);
  }

  const changelog = readFileSync(join(directory, 'CHANGELOG.md'), 'utf8');
  const headings = [...changelog.matchAll(/^## (.+)$/gm)];
  const index = headings.findIndex(/** Locates the heading for this version. */ (heading) => heading[1].trim() === version);
  if (index === -1) {
    throw new Error(`Could not find release notes for ${tag} in the package changelog.`);
  }
  const heading = headings[index];
  const notes = changelog.slice(heading.index + heading[0].length, headings[index + 1]?.index).trim();
  execFileSync('gh', ['release', 'create', tag, '--verify-tag', '--title', tag, '--notes', notes], { stdio: 'inherit' });
}

const sha = /^[0-9a-f]{40}$/;
if (!sha.test(BEFORE_SHA ?? '') || !sha.test(VERSION_SHA ?? '') || git('rev-parse', 'HEAD').trim() !== VERSION_SHA) {
  throw new Error('Expected a checkout of the supplied Changesets version commit.');
}

const packages = getVersionChanges();
if (packages.size === 0) {
  console.log('No public package versions changed.');
  process.exit(0);
}

const tagRefs = [...packages].map(/** Builds the expected Changesets tag for each package. */ ([name, { version }]) => (
  `refs/tags/${name}@${version}`
));
const existingRefs = readTags(tagRefs);
verifyReleaseTags(tagRefs.filter(/** Checks tags that existed before this release attempt. */ (ref) => existingRefs.has(ref)));

publishPackages(packages);
recoverReleaseTags(packages, readTags(tagRefs));
verifyReleaseTags(tagRefs);
execFileSync('git', ['push', 'origin', ...tagRefs], { stdio: 'inherit' });
for (const [name, pkg] of packages) {
  createGitHubRelease(`${name}@${pkg.version}`, pkg);
}
