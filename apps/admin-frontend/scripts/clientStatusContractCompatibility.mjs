const clientsStatus =
  /(^  '\/api\/v\{version\}\/clients': \{\n(?: {4}[^\n]*\n)*?    get: \{\n      parameters: \{\n        query\?: \{\n(?: {10}[^\n]*\n)*?          Status\?: )([^\n]+);$/m;
const statusUnion = "'active' | 'inactive' | 'all'";

export function normalizeClientStatusContract(types) {
  if (types.match(clientsStatus)?.[2]?.toLowerCase() !== statusUnion) return types;
  return types.replace(clientsStatus, '$1' + statusUnion + ';');
}
