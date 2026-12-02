# Nginx: limites de requisição

Este guia registra os limites instalados na VM. A configuração vive no servidor; o deploy da
aplicação não cria nem altera esses arquivos. A decisão está em
[plataforma](decisions/platform.md); os sites e serviços estão em
[PRODUCTION](PRODUCTION.md#nginx-e-serviços).

## Estado atual

O Identity mantém seus bloqueios ativos. API e MCP estão em simulação: contabilizam excessos, mas
não bloqueiam por taxa ou concorrência. Os limites de corpo já estão ativos nos três serviços.
Os valores de API e MCP são pontos de partida para calibrar com uso autenticado representativo.

| Serviço        | Chave e alcance                        | Taxa     | Rajada | Estado     |
| -------------- | -------------------------------------- | -------- | ------ | ---------- |
| Identity geral | IP, todas as requisições               | 10/s     | 30     | Bloqueando |
| Identity login | IP, POST no location de /Account/Login | 10/min   | 5      | Bloqueando |
| Identity token | IP, location de /connect/token         | 5/s      | 10     | Bloqueando |
| API            | IP, exceto OPTIONS                     | 600/min  | 100    | Simulação  |
| API            | Token                                  | 300/min  | 50     | Simulação  |
| MCP            | IP, exceto OPTIONS                     | 1200/min | 200    | Simulação  |
| MCP            | Token                                  | 120/min  | 30     | Simulação  |

O MCP também simula um limite de **8 requisições em processamento simultâneo por token**, por meio
de `limit_conn agenza_edge_mcp_conn 8`. Todos os `limit_req` usam `nodelay`: a rajada permite
excesso imediato, sem fila de espera.

O corpo é limitado a **64 KiB no Identity, 64 KiB na API e 1 MiB no MCP**. Não há limite específico
para `/connect/authorize`: ele continua protegido pelo limite geral do Identity.

O IP vem de `$binary_remote_addr`, depois da recuperação do IP real da Cloudflare em
`/etc/nginx/conf.d/cloudflare-realip.conf`. A chave por token usa os 32 primeiros caracteres da
assinatura do JWT enviado por Bearer nos métodos GET, POST, PUT, PATCH e DELETE. O Nginx não valida
esse token: um token inventado abre outro contador; o limite por IP protege contra isso. Renovar um
token também muda o contador, portanto esses limites não são quotas por usuário ou tenant.
OPTIONS não consome os contadores de API/MCP e chega ao CORS da aplicação.

## Contadores e log de API/MCP

`/etc/nginx/conf.d/agenza-api-mcp-limits.conf`, incluído no contexto `http`:

```nginx
# Preflights chegam ao CORS da aplicação sem consumir os limites.
map $request_method $agenza_edge_ip_key {
    default $binary_remote_addr;
    OPTIONS "";
}

map "$request_method $http_authorization" $agenza_edge_bearer_key {
    default "";
    "~*^(?:GET|POST|PUT|PATCH|DELETE) Bearer\s+[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.(?<agenza_edge_signature>[A-Za-z0-9_-]{32})[A-Za-z0-9_-]*$" $agenza_edge_signature;
}

limit_req_zone $agenza_edge_ip_key
    zone=agenza_edge_api_ip:10m rate=600r/m;

limit_req_zone $agenza_edge_bearer_key
    zone=agenza_edge_api_bearer:10m rate=300r/m;

limit_req_zone $agenza_edge_ip_key
    zone=agenza_edge_mcp_ip:10m rate=1200r/m;

limit_req_zone $agenza_edge_bearer_key
    zone=agenza_edge_mcp_bearer:10m rate=120r/m;

limit_conn_zone $agenza_edge_bearer_key
    zone=agenza_edge_mcp_conn:10m;

# Sem Authorization, corpo ou parâmetros da URL.
log_format agenza_edge_limits escape=json
    '{"time":"$time_iso8601","service":"$server_name",'
    '"ip":"$remote_addr","method":"$request_method","uri":"$uri",'
    '"status":$status,"seconds":$request_time,'
    '"limit_req":"$limit_req_status",'
    '"limit_conn":"$limit_conn_status"}';
```

## CORS e resposta 429 de API/MCP

`/etc/nginx/conf.d/agenza-api-mcp-cors.conf`, no contexto `http`:

```nginx
map $http_origin $agenza_edge_api_cors_origin {
    default "";
    "https://agenza.itactic.com.br" "https://agenza.itactic.com.br";
}

map $http_origin $agenza_edge_mcp_cors_origin {
    default "";
    "https://vscode.dev" "https://vscode.dev";
    "https://insiders.vscode.dev" "https://insiders.vscode.dev";
}

map $server_name $agenza_edge_cors_origin {
    default "";
    apiagenza.itactic.com.br $agenza_edge_api_cors_origin;
    mcpagenza.itactic.com.br $agenza_edge_mcp_cors_origin;
}
```

Os mapas ficam separados para evitar chaves longas que excedam `map_hash_bucket_size`. Uma origem
não permitida produz valor vazio e não recebe `Access-Control-Allow-Origin`.

`/etc/nginx/snippets/agenza-api-mcp-rate-limited.conf`:

```nginx
error_page 429 @agenza_edge_rate_limited;

location @agenza_edge_rate_limited {
    internal;
    charset utf-8;
    default_type application/json;

    add_header Cache-Control "no-store" always;
    add_header Retry-After "10" always;
    add_header Access-Control-Allow-Origin $agenza_edge_cors_origin always;
    add_header Access-Control-Expose-Headers "Retry-After" always;
    add_header Vary "Origin" always;

    return 429 '{"type":"about:blank","title":"Muitas solicitações em pouco tempo.","detail":"Aguarde alguns segundos e tente novamente.","status":429,"code":"RateLimit.Exceeded"}';
}
```

A resposta da borda não passa pelo CORS do ASP.NET Core. Se uma origem mudar, atualize estes mapas
junto com `Cors:SpaOrigin` da API ou `Cors:AllowedOrigins` do MCP. O Identity tem sua própria lista
`Cors:AllowedOrigins` para a origem do SPA. `Retry-After` é uma orientação fixa de 10 segundos; não
garante que a concorrência já tenha diminuído quando o cliente tentar novamente.

O frontend já normaliza 429 como `RateLimit.Exceeded`, com mensagem própria, sem retry automático nem
contagem regressiva ([contrato da API](API.md#6-frontend-consumption-and-message-policy)).
Este snippet está incluído somente na API e no MCP; o Identity preserva sua resposta e seus
cabeçalhos atuais.

## Blocos dos servidores

Os blocos abaixo já estão em `/etc/nginx/sites-available/agenza`, nos `server` correspondentes. Ao
atualizar, substitua as diretivas do bloco existente; não duplique `client_max_body_size`. Preserve os
`location`, encaminhamentos, TLS e demais proteções. Um `location` com `limit_req` próprio não herda
os `limit_req` do `server`: confira o arquivo completo com `sudo nginx -T`.

### API

```nginx
client_max_body_size 64k;

limit_req_dry_run on;
limit_req_status 429;
limit_req_log_level info;
limit_req zone=agenza_edge_api_ip burst=100 nodelay;
limit_req zone=agenza_edge_api_bearer burst=50 nodelay;

access_log /var/log/nginx/api-limits-access.log agenza_edge_limits;
error_log /var/log/nginx/error.log warn;

include /etc/nginx/snippets/agenza-api-mcp-rate-limited.conf;
```

### MCP

```nginx
client_max_body_size 1m;

limit_req_dry_run on;
limit_conn_dry_run on;
limit_req_status 429;
limit_conn_status 429;
limit_req_log_level info;
limit_conn_log_level info;

limit_req zone=agenza_edge_mcp_ip burst=200 nodelay;
limit_req zone=agenza_edge_mcp_bearer burst=30 nodelay;
limit_conn agenza_edge_mcp_conn 8;

access_log /var/log/nginx/mcp-limits-access.log agenza_edge_limits;
error_log /var/log/nginx/error.log warn;

include /etc/nginx/snippets/agenza-api-mcp-rate-limited.conf;
```

### Identity

Em `/etc/nginx/conf.d/agenza-identity.conf`, a parte dos contadores permanece:

```nginx
map $request_method $agenza_identity_login_key {
    default "";
    POST $binary_remote_addr;
}

limit_req_zone $binary_remote_addr zone=agenza_identity_requests:1m rate=10r/s;
limit_req_zone $agenza_identity_login_key zone=agenza_identity_login:1m rate=10r/m;
limit_req_zone $binary_remote_addr zone=agenza_identity_token:1m rate=5r/s;
```

No `server` do Identity, permanecem as diretivas abaixo. Os dois `location` mostrados são apenas os
de login e token; preserve também as restrições dos endpoints internos e o encaminhamento geral.

```nginx
client_max_body_size 64k;
limit_req zone=agenza_identity_requests burst=30 nodelay;
limit_req_status 429;
limit_req_log_level warn;

location ~* ^/account/login(?:/|$) {
    limit_req zone=agenza_identity_requests burst=30 nodelay;
    limit_req zone=agenza_identity_login burst=5 nodelay;
    proxy_pass http://127.0.0.1:5001;
}

location ~* ^/connect/token(?:/|$) {
    limit_req zone=agenza_identity_requests burst=30 nodelay;
    limit_req zone=agenza_identity_token burst=10 nodelay;
    proxy_pass http://127.0.0.1:5001;
}
```

Não habilite dry run no Identity: ele desativaria bloqueios existentes. Preserve seus mapas de
CSP/HSTS, cabeçalhos, timeouts e `log_format agenza_identity`. O acesso fica em
`/var/log/nginx/identity-access.log`, com o campo `limit`; `error_log /dev/null` evita registrar URLs
com parâmetros OAuth no log nativo. O bloqueio por conta e os limites de corpo dos endpoints
continuam na aplicação.

## Aplicação e calibração

Antes de editar, faça backup da configuração. Após uma alteração:

```bash
sudo nginx -t && sudo systemctl reload nginx
systemctl is-active nginx
```

O limite de corpo vale imediatamente e responde 413 quando excedido, mesmo com a taxa em simulação.
Uma consulta a /api/v1.0/clients ou /mcp sem token deve receber 401; ela testa o encaminhamento,
mas não os contadores por token.
Valide também consultas autenticadas pela API e pelo MCP. No log, `PASSED` indica passagem pelo
controle; no MCP autenticado, confira também `limit_conn`. Um preflight OPTIONS da API pode retornar
204, com os campos dos limites vazios.

Observe alguns dias de uso representativo, incluindo provedores MCP com IP compartilhado:

```bash
sudo tail -n 10 \
  /var/log/nginx/api-limits-access.log \
  /var/log/nginx/mcp-limits-access.log

sudo grep -c '"limit_req":"REJECTED_DRY_RUN"' \
  /var/log/nginx/api-limits-access.log \
  /var/log/nginx/mcp-limits-access.log

sudo grep -c '"limit_conn":"REJECTED_DRY_RUN"' \
  /var/log/nginx/mcp-limits-access.log
```

Os campos `REJECTED_DRY_RUN` registram o que seria bloqueado. Contadores zerados com poucas chamadas
não comprovam que os valores suportam o uso real. Estes access logs omitem Authorization, corpo e
query string. As mensagens nativas dos limitadores estão em `info`, abaixo do nível `warn` dos
error logs de API/MCP; use os access logs para calibrar.

Quando os valores estiverem calibrados, altere `limit_req_dry_run` para `off` somente na API e no MCP
e `limit_conn_dry_run` para `off` no MCP. Rode `nginx -t` e recarregue. Se houver bloqueio de uso
legítimo, restaure `on` nos mesmos servidores, valide e recarregue. O Identity continua ativo em ambas
as fases. Depois da ativação, verifique a resposta 429, o JSON, o `Retry-After` e o CORS de cada origem
permitida.

O limite por IPv6 vale para o endereço completo; um cliente pode trocar o endereço dentro de um
bloco `/64`. Esses limites não substituem quotas de negócio na aplicação.
