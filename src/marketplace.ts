import { Readable } from 'node:stream';
import { getBasicHandler, WebApi } from 'azure-devops-node-api';
import { GalleryApi } from 'azure-devops-node-api/GalleryApi';
import { ExtensionQueryFlags } from 'azure-devops-node-api/interfaces/GalleryInterfaces';
import type { Memento } from 'vscode';
import { packageFiles, reviewedPackage } from './reviewedPackage';

const marketplace = 'https://marketplace.visualstudio.com';
const conflict = 'This version already exists. Package a higher version before publishing.';
const unknown = 'Submission outcome unknown. Check the version in Marketplace Manager before trying again. No automatic retry.';
const pending = new Set<string>();

type Package = Awaited<ReturnType<typeof reviewedPackage>>;

export async function release(pkg: Package, state: Memento, token: string,
    checkEnabled: () => void, confirm: (detail: string) => Promise<boolean>) {
    const { id, version, digest } = pkg;
    const [publisher, name] = id.split('.');
    const key = 'marketplace.' + id.toLowerCase() + '.' + version;
    const previous = state.get<{ status: string }>(key);
    if (previous?.status === 'accepted' || previous?.status === 'conflict') return conflict;
    if (pending.has(key)) throw new Error('Already publishing this version.');
    const record = (status: string) => state.update(key, { status, digest, time: Date.now() });
    const auth = getBasicHandler('OAuth', token);
    const options = { allowRedirects: false, allowRetries: false, socketTimeout: 60000 };
    const client = new WebApi(marketplace, auth, options);
    const gallery = new GalleryApi(marketplace, [auth], options);

    async function access() {
        checkEnabled();
        try {
            const user = (await client.connect()).authenticatedUser;
            const roles = await client.getSecurityRolesApi();
            const assignments = await roles.getRoleAssignments('gallery.publisher', publisher);
            const assignment = assignments.find(item => user?.id && item.identity.id === user.id &&
                /^(Owner|Creator|Contributor)$/i.test(item.role.name));
            if (assignment?.identity.displayName) return assignment.identity;
        } catch {
            // SDK failures can contain request details. Never surface the raw error.
        }
        throw new Error('Cannot verify publishing permission. Check the publisher ID, account role and Marketplace (Manage) token.');
    }

    pending.add(key);
    try {
        const identity = await access();
        let update = false;
        try {
            const listing = await gallery.getExtension(undefined, publisher, name, undefined, ExtensionQueryFlags.IncludeVersions);
            // The SDK resolves a 404 with null for a first release.
            if (listing != null) {
                if (!listing.versions) throw new Error();
                if (listing.versions.some(item => item.version === version)) return conflict;
                update = true;
            }
        } catch (error) {
            if ((error as { statusCode?: number }).statusCode !== 404) {
                throw new Error('Could not verify Marketplace versions. No package was sent.');
            }
        }
        const url = marketplace + '/items?itemName=' + id;
        const detail = [
            ...(previous?.status === 'unknown' ? ['Previous outcome unknown. Verify the release in Marketplace Manager before retrying.'] : []),
            (update ? 'Update ' : 'Create ') + id + ' v' + version,
            'Account · ' + identity.displayName + ' · Publisher · ' + publisher,
            'Public listing · ' + url, pkg.path, ...await packageFiles(await pkg.recheck()), 'SHA-256 · ' + digest
        ].join('\n');
        if (!await confirm(detail)) return 'Publishing cancelled. Your VSIX is still local.';
        if ((await access()).id !== identity.id) throw new Error('Account changed. Review the package again.');
        const bytes = await pkg.recheck();
        await record('unknown');
        checkEnabled();
        let result;
        try {
            const stream = Readable.from(bytes);
            result = update ? await gallery.updateExtension(undefined, stream, publisher, name) :
                await gallery.createExtension(undefined, stream);
        } catch (error) {
            const status = (error as { statusCode?: number }).statusCode;
            if (status === 409) {
                await record('conflict');
                return conflict;
            }
            if (status && [400, 401, 403, 404, 413, 422].includes(status)) {
                await record('rejected');
                return 'Marketplace rejected the submission (HTTP ' + status + '). Check permissions and package details. Your VSIX is still local.';
            }
            return unknown;
        }
        if (result?.extensionName !== name || !result.versions?.some(item => item.version === version)) return unknown;
        await record('accepted');
        return 'Marketplace accepted ' + id + ' v' + version + '. Availability may take time. ' + url;
    } finally {
        pending.delete(key);
    }
}
