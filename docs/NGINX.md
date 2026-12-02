# Nginx: limites de requisição

O Nginx da VM é a camada que limita o ritmo e o tamanho das requisições. O arquivo de site e estes
trechos vivem só na VM; este guia é a referência para recriá-los. A decisão e a alternativa recusada
estão em [plataforma](decisions/platform.md); onde cada arquivo fica está em
[PRODUCTION](PRODUCTION.md#nginx-e-serviços). Os números são estimativas para calibrar, não medições.

## Chaves e valores

- **`POST /Account/Login`:** por IP, 10 por minuto, rajada de 5.
- **`POST /connect/token`:** por IP, 30 por minuto, rajada de 10.
- **`/connect/authorize`:** por IP, 60 por minuto, rajada de 20.
- **API:** 300 por minuto por token e 600 por minuto por IP.
- **MCP:** 120 por minuto por token, 1200 por minuto por IP e 8 conexões simultâneas por token.
- **Corpo da requisição:** Identity 16k, API 64k, MCP 128k.

O token é identificado pelos 32 primeiros caracteres da assinatura do JWT. O Nginx não valida o
token: um token inventado abre um contador novo, e o limite por IP é a proteção contra isso. No MCP o
IP é só um piso, porque provedores de agentes compartilham endereços de saída.

## Arquivo http

`/etc/nginx/conf.d/agenza-rate-limit.conf`, no contexto `http`:

```nginx
limit_req_status 429;
limit_conn_status 429;
limit_req_log_level warn;
limit_conn_log_level warn;

# Chave vazia não conta para o limite. Os caminhos ignoram maiúsculas porque o ASP.NET Core roteia
# assim e `/account/login` não pode escapar do limite.
map "$request_method $uri" $agenza_login_key {
    default "";
    "~*^POST /account/login/?$" $binary_remote_addr;
}

map "$request_method $uri" $agenza_token_key {
    default "";
    "~*^POST /connect/token/?$" $binary_remote_addr;
}

map "$request_method $uri" $agenza_authorize_key {
    default "";
    "~*^(?:GET|POST) /connect/authorize/?$" $binary_remote_addr;
}

# O preflight (OPTIONS) fica fora desta chave de propósito.
map "$request_method $http_authorization" $agenza_bearer_key {
    default "";
    "~*^(?:GET|POST|PUT|PATCH|DELETE) Bearer\s+\S+\.(?<signature>[A-Za-z0-9_-]{32})" $signature;
}

limit_req_zone $agenza_login_key zone=agenza_login:1m rate=10r/m;
limit_req_zone $agenza_token_key zone=agenza_token:1m rate=30r/m;
limit_req_zone $agenza_authorize_key zone=agenza_authorize:1m rate=60r/m;

limit_req_zone $binary_remote_addr zone=agenza_api_ip:10m rate=600r/m;
limit_req_zone $agenza_bearer_key zone=agenza_api_bearer:10m rate=300r/m;

limit_req_zone $binary_remote_addr zone=agenza_mcp_ip:10m rate=1200r/m;
limit_req_zone $agenza_bearer_key zone=agenza_mcp_bearer:10m rate=120r/m;
limit_conn_zone $agenza_bearer_key zone=agenza_mcp_conn:10m;
```

## Resposta 429

`/etc/nginx/snippets/agenza-rate-limited-response.conf`. A resposta do Nginx não passa pelo CORS do
ASP.NET Core: sem estes cabeçalhos o navegador esconderia o 429 e o `Retry-After` do SPA. Se a origem
do SPA mudar, atualize o cabeçalho junto com `Cors:AllowedOrigins` do Identity e `Cors:SpaOrigin` da
API.

```nginx
error_page 429 @agenza_rate_limited;

location @agenza_rate_limited {
    internal;
    charset utf-8;
    default_type application/json;
    add_header Retry-After 10 always;
    add_header Access-Control-Allow-Origin "https://agenza.itactic.com.br" always;
    add_header Access-Control-Expose-Headers "Retry-After" always;
    add_header Vary Origin always;
    return 429 '{"type":"https://agenza/errors/rate-limit","title":"Muitas requisições.","detail":"Houve requisições demais em pouco tempo. Aguarde alguns segundos e tente novamente.","status":429,"code":"RateLimit.Exceeded"}';
}
```

## Por servidor

Cada `server` de `/etc/nginx/sites-available/agenza` recebe o seu bloco, dentro do `server`. Os
limites herdam para os `location` que não definem `limit_req`; confira com
`sudo nginx -T | grep -n limit_` antes de ativar.

Identity:

```nginx
client_max_body_size 16k;
limit_req_dry_run on;
limit_req zone=agenza_login burst=5 nodelay;
limit_req zone=agenza_token burst=10 nodelay;
limit_req zone=agenza_authorize burst=20 nodelay;
include snippets/agenza-rate-limited-response.conf;
```

API:

```nginx
client_max_body_size 64k;
limit_req_dry_run on;
limit_req zone=agenza_api_ip burst=100 nodelay;
limit_req zone=agenza_api_bearer burst=50 nodelay;
include snippets/agenza-rate-limited-response.conf;
```

MCP:

```nginx
client_max_body_size 128k;
limit_req_dry_run on;
limit_conn_dry_run on;
limit_req zone=agenza_mcp_ip burst=200 nodelay;
limit_req zone=agenza_mcp_bearer burst=30 nodelay;
limit_conn agenza_mcp_conn 8;
include snippets/agenza-rate-limited-response.conf;
```

## Ativação

`limit_req_dry_run on` registra no `/var/log/nginx/error.log` o que seria recusado e não recusa nada.
O limite de corpo já vale desde o início.

1. Crie os arquivos, inclua os blocos, rode `sudo nginx -t` e `sudo systemctl reload nginx`.
2. Use o sistema por alguns dias e procure `dry run` no log. Entradas de uso legítimo indicam um
   limite baixo demais.
3. Remova `limit_req_dry_run on;` (e `limit_conn_dry_run on;` no MCP), rode `nginx -t` e recarregue.
4. Verifique: dez `POST` rápidos em `/Account/Login` com a senha errada terminam em `429`, com o corpo
   JSON e o `Retry-After`.

Quem passar do limite de login vê o JSON cru, não a tela do Identity. O limite por IPv6 vale para o
endereço completo, então um bloco `/64` pode girar o endereço.
