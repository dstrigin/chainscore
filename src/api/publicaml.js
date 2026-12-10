const ethereumAddressPattern = /^0x[0-9a-f]{40}$/i;
const apiBaseUrl = (import.meta.env?.VITE_PUBLICAML_API_BASE_URL ?? '').replace(/\/+$/, '');

class PublicAML {
    async risk(address) {
        const url = `${apiBaseUrl}/api/publicaml/enrich`;

        const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            addresses: [{ wallet_address: address, chain: 'ETH' }],
            }),
        });

        if (!res.ok) {
            throw new Error(`ERROR! Response status: ${res.status}`);
        }

        const { entities } = await res.json()
        const e = entities[0] // absent = not_found: no data, which is not "clean"

        if (e) {
            console.log(e.risk.score)
            return e.risk.score
        } else {
            return null
        }
    }

    async addressTransactions(address, signal) {
        const res = await fetch(`${apiBaseUrl}/api/publicaml/address-transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address, chain: 'ETH', limit: 25, offset: 0 }),
            signal,
        });

        if (!res.ok) {
            throw new Error(`ERROR! Response status: ${res.status}`);
        }

        const { transactions } = await res.json();
        if (!Array.isArray(transactions) || !transactions.every((row) =>
            typeof row?.block_number === 'string' &&
            typeof row.counterparty === 'string' &&
            (row.symbol == null || typeof row.symbol === 'string') &&
            (row.token_address == null || typeof row.token_address === 'string')
        )) {
            throw new Error('Invalid transaction history response');
        }

        return transactions;
    }
}

export { ethereumAddressPattern, PublicAML };
