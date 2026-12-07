class PublicAML {
    async risk(address) {
        const url = '/api/publicaml/enrich';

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

}

export { PublicAML };
