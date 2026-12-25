import type { Memento } from 'vscode';
import { fromBufferPromise } from 'yauzl';
import { AccessCheck, publisherAccess } from './publisher';
import { reviewedPackage } from './reviewedPackage';

interface Simulation {
    access: AccessCheck;
    lookup(id: string, version: string): Promise<'present' | 'absent' | 'unknown'>;
    submit(bytes: Buffer): Promise<'accepted' | 'rejected' | 'conflict'>;
}

type Package = Awaited<ReturnType<typeof reviewedPackage>>;
const conflict = 'This version already exists in the rehearsal. Package a higher version to simulate an update.';
const unknown = 'Simulated outcome unknown. Check the exact version again before retrying. Your VSIX is still local.';

export async function rehearse(pkg: Package, state: Memento, simulation: Simulation,
    confirm: (detail: string) => Promise<boolean>) {
    const { id, version, digest } = pkg;
    const publisher = id.split('.')[0];
    const identity = await publisherAccess(publisher, simulation.access);
    const key = 'rehearsal.' + id + '.' + version;
    const record = (status: string) => state.update(key, { id, version, digest, status, time: Date.now() });
    const previous = state.get<{ status: string }>(key);
    const found = await simulation.lookup(id, version).catch(() => 'unknown');
    if (found === 'present' || previous?.status === 'accepted' || previous?.status === 'conflict') return conflict;
    if (found !== 'absent') return unknown;

    const files = [];
    const zip = await fromBufferPromise(await pkg.recheck(), { strictFileNames: true });
    for await (const entry of zip.eachEntry()) files.push(entry.fileName);
    const detail = [
        ...(previous?.status === 'unknown' ? ['Previous result unknown. Version check found no listing. Review before retrying.'] : []),
        'Local simulation only. No Microsoft sign-in or Marketplace upload.',
        'Simulated account · ' + identity.account + ' · tenant ' + identity.tenant,
        'Publisher · ' + publisher, id + ' v' + version, ...files,
        'SHA-256 · ' + digest, 'Future listing · https://marketplace.visualstudio.com/items?itemName=' + id
    ].join('\n');
    if (!await confirm(detail)) return 'Rehearsal cancelled. Your VSIX is still local.';

    const current = await publisherAccess(publisher, simulation.access);
    if (current.account !== identity.account || current.tenant !== identity.tenant) {
        throw new Error('Account or tenant changed. Review the package again.');
    }
    const archive = await pkg.recheck();
    // Persist uncertainty before handing off bytes, including if the host closes mid-operation.
    await record('unknown');
    const result = await simulation.submit(archive).catch(() => 'unknown');
    if (result !== 'accepted' && result !== 'rejected' && result !== 'conflict') return unknown;
    await record(result);
    if (result === 'conflict') return conflict;
    if (result === 'rejected') return 'Simulated submission rejected. Check permissions and package details before retrying.';
    return 'Simulated acceptance only. Nothing was published. Marketplace acceptance would not guarantee search availability.';
}
