# MCP registry listing

day3's remote MCP server is listed in the official registry as `app.day3/email`
(https://registry.modelcontextprotocol.io/v0/servers?search=app.day3). Glama and
PulseMCP import from that registry.

Ownership is proved over HTTP: `public/.well-known/mcp-registry-auth` holds the
public Ed25519 key. The private key is NOT in this repo; it lives on Morten's
machine at `C:/Users/morte/.mcp-registry/day3-key.pem`. Removing the well-known
file breaks future publishes, not the existing listing.

To update the listing: bump `version` in `server.json`, then from this folder

    mcp-publisher login http --domain day3.app --private-key <hex private key>
    mcp-publisher publish

The hex key comes from
`openssl pkey -in day3-key.pem -noout -text | grep -A3 priv: | tail -n +2 | tr -d ' :\n'`.
Get `mcp-publisher` from the releases of github.com/modelcontextprotocol/registry.
