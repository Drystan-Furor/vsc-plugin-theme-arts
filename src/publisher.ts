export interface PublisherIdentity {
    account: string;
    tenant: string;
    publisher: string;
    expires: number;
    canPublish: boolean;
}

export type AccessCheck = () => Promise<PublisherIdentity | undefined>;

export async function publisherAccess(publisher: string, check: AccessCheck) {
    let identity;
    try {
        identity = await check();
    } catch {
        throw new Error('Cannot verify publisher access. Check the Microsoft identity provider.');
    }
    if (!identity) throw new Error('Sign in with the Microsoft account for this publisher.');
    if (!identity.account.trim() || !identity.tenant.trim()) throw new Error('Confirm the account and tenant. Identity is unclear.');
    if (identity.publisher !== publisher) throw new Error('Check the publisher ID in Package Theme.');
    if (!Number.isFinite(identity.expires) || identity.expires <= Date.now()) {
        throw new Error('Access expired. Sign in again with the same Microsoft account.');
    }
    if (identity.canPublish !== true) throw new Error('Ask the publisher owner to grant publishing permission.');
    return identity;
}
