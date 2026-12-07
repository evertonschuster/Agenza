/**
 * GENERATED FILE — do not hand-edit. Regenerate with `npm run generate:api-types`.
 * Source: the OpenAPI document of services-service.
 */

export interface paths {
  '/api/v{version}/appointments': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['CreateAppointmentCommand'];
          'text/json': components['schemas']['CreateAppointmentCommand'];
          'application/*+json': components['schemas']['CreateAppointmentCommand'];
        };
      };
      responses: {
        /** @description Created */
        201: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfAppointmentResponse'];
            'application/json': components['schemas']['ApiResponseOfAppointmentResponse'];
            'text/json': components['schemas']['ApiResponseOfAppointmentResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/appointments/overlaps': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: {
          /** @description ID do serviço que se pretende agendar, em formato UUID. */
          ServiceId?: string;
          /** @description Dia e hora pretendidos como instante em UTC (por exemplo 2026-12-10T17:00:00Z). */
          StartsAt?: string;
        };
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfIReadOnlyListOfAppointmentOverlapResponse'];
            'application/json': components['schemas']['ApiResponseOfIReadOnlyListOfAppointmentOverlapResponse'];
            'text/json': components['schemas']['ApiResponseOfIReadOnlyListOfAppointmentOverlapResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/appointments/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfAppointmentResponse'];
            'application/json': components['schemas']['ApiResponseOfAppointmentResponse'];
            'text/json': components['schemas']['ApiResponseOfAppointmentResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/categories': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: {
          /** @description Trecho do nome da categoria. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades. */
          search?: string;
          /** @description Página dos resultados, começando em 1. Padrão: 1. */
          page?: number;
          /** @description Quantidade de itens por página, entre 1 e 100. Padrão: 20. */
          pageSize?: number;
        };
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfPagedResultOfCategoryResponse'];
            'application/json': components['schemas']['ApiResponseOfPagedResultOfCategoryResponse'];
            'text/json': components['schemas']['ApiResponseOfPagedResultOfCategoryResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['CreateCategoryCommand'];
          'text/json': components['schemas']['CreateCategoryCommand'];
          'application/*+json': components['schemas']['CreateCategoryCommand'];
        };
      };
      responses: {
        /** @description Created */
        201: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfCategoryResponse'];
            'application/json': components['schemas']['ApiResponseOfCategoryResponse'];
            'text/json': components['schemas']['ApiResponseOfCategoryResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/categories/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfCategoryResponse'];
            'application/json': components['schemas']['ApiResponseOfCategoryResponse'];
            'text/json': components['schemas']['ApiResponseOfCategoryResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['UpdateCategoryCommand'];
          'text/json': components['schemas']['UpdateCategoryCommand'];
          'application/*+json': components['schemas']['UpdateCategoryCommand'];
        };
      };
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfCategoryResponse'];
            'application/json': components['schemas']['ApiResponseOfCategoryResponse'];
            'text/json': components['schemas']['ApiResponseOfCategoryResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    post?: never;
    delete: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description No Content */
        204: {
          headers: {
            [name: string]: unknown;
          };
          content?: never;
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/clients': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: {
          /** @description Trecho do nome, do e-mail, do CPF ou do telefone do cliente. CPF e telefone aceitam busca com ou sem máscara; o telefone aceita trechos de 1 a 15 dígitos, sem inferir DDD ou código do país. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades. */
          search?: string;
          /** @description Situação do cliente: active (somente ativos), inactive (somente inativos) ou all (todos). Ausente lista todos. */
          status?: 'active' | 'inactive' | 'all';
          /** @description ID de uma etiqueta em formato UUID para filtrar os clientes. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados. */
          tagId?: string;
          /** @description Mês de aniversário, de 1 (janeiro) a 12 (dezembro), independentemente do ano de nascimento. Clientes sem data de nascimento ficam fora deste filtro; nascidos em 29 de fevereiro aparecem em fevereiro. Omita ou envie null para qualquer mês. */
          birthdayMonth?: number;
          /** @description Página dos resultados, começando em 1. Padrão: 1. */
          page?: number;
          /** @description Quantidade de itens por página, entre 1 e 100. Padrão: 20. */
          pageSize?: number;
        };
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfPagedResultOfClientListItemResponse'];
            'application/json': components['schemas']['ApiResponseOfPagedResultOfClientListItemResponse'];
            'text/json': components['schemas']['ApiResponseOfPagedResultOfClientListItemResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['CreateClientCommand'];
          'text/json': components['schemas']['CreateClientCommand'];
          'application/*+json': components['schemas']['CreateClientCommand'];
        };
      };
      responses: {
        /** @description Created */
        201: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfClientResponse'];
            'application/json': components['schemas']['ApiResponseOfClientResponse'];
            'text/json': components['schemas']['ApiResponseOfClientResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/clients/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfClientResponse'];
            'application/json': components['schemas']['ApiResponseOfClientResponse'];
            'text/json': components['schemas']['ApiResponseOfClientResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['UpdateClientCommand'];
          'text/json': components['schemas']['UpdateClientCommand'];
          'application/*+json': components['schemas']['UpdateClientCommand'];
        };
      };
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfClientResponse'];
            'application/json': components['schemas']['ApiResponseOfClientResponse'];
            'text/json': components['schemas']['ApiResponseOfClientResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    post?: never;
    delete: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description No Content */
        204: {
          headers: {
            [name: string]: unknown;
          };
          content?: never;
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/clients/{id}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfClientResponse'];
            'application/json': components['schemas']['ApiResponseOfClientResponse'];
            'text/json': components['schemas']['ApiResponseOfClientResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/clients/{id}/reactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfClientResponse'];
            'application/json': components['schemas']['ApiResponseOfClientResponse'];
            'text/json': components['schemas']['ApiResponseOfClientResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/services': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: {
          /** @description Busca do serviço, com até 254 caracteres. Um texto formado somente por dígitos que represente um inteiro positivo filtra somente pelo código exato; os demais textos buscam por trecho do nome, ignorando maiúsculas, minúsculas e espaços nas extremidades. `code` informado tem prioridade sobre `search`. Ausente, null, vazio ou só espaços não aplica busca. */
          search?: string;
          /** @description ID da categoria em formato UUID para filtrar os serviços. Use um ID de list_categories. Omita ou envie null para qualquer categoria. */
          categoryId?: string;
          /** @description ID de uma etiqueta em formato UUID para filtrar os serviços. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados. */
          tagId?: string;
          /** @description Situação do serviço: active (somente ativos), inactive (somente inativos) ou all (todos). Ausente ou null lista somente ativos. */
          status?: 'active' | 'inactive' | 'all';
          /** @description Código exato do serviço, como inteiro positivo. Quando informado, tem prioridade sobre `search`. Pode ser combinado com categoria, etiqueta e situação. Ausente ou null usa `search`, quando fornecido. */
          code?: number;
          /** @description Página dos resultados, começando em 1. Padrão: 1. */
          page?: number;
          /** @description Quantidade de itens por página, entre 1 e 100. Padrão: 20. */
          pageSize?: number;
        };
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfPagedResultOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfPagedResultOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfPagedResultOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['CreateServiceCommand'];
          'text/json': components['schemas']['CreateServiceCommand'];
          'application/*+json': components['schemas']['CreateServiceCommand'];
        };
      };
      responses: {
        /** @description Created */
        201: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/services/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['UpdateServiceCommand'];
          'text/json': components['schemas']['UpdateServiceCommand'];
          'application/*+json': components['schemas']['UpdateServiceCommand'];
        };
      };
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    post?: never;
    delete: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description No Content */
        204: {
          headers: {
            [name: string]: unknown;
          };
          content?: never;
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/services/{id}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/services/{id}/reactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfServiceResponse'];
            'application/json': components['schemas']['ApiResponseOfServiceResponse'];
            'text/json': components['schemas']['ApiResponseOfServiceResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/tags': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: {
          /** @description Trecho do nome da etiqueta. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades. */
          search?: string;
          /** @description Página dos resultados, começando em 1. Padrão: 1. */
          page?: number;
          /** @description Quantidade de itens por página, entre 1 e 100. Padrão: 20. */
          pageSize?: number;
        };
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfPagedResultOfTagResponse'];
            'application/json': components['schemas']['ApiResponseOfPagedResultOfTagResponse'];
            'text/json': components['schemas']['ApiResponseOfPagedResultOfTagResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['CreateTagCommand'];
          'text/json': components['schemas']['CreateTagCommand'];
          'application/*+json': components['schemas']['CreateTagCommand'];
        };
      };
      responses: {
        /** @description Created */
        201: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfTagResponse'];
            'application/json': components['schemas']['ApiResponseOfTagResponse'];
            'text/json': components['schemas']['ApiResponseOfTagResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v{version}/tags/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfTagResponse'];
            'application/json': components['schemas']['ApiResponseOfTagResponse'];
            'text/json': components['schemas']['ApiResponseOfTagResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    put: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody: {
        content: {
          'application/json': components['schemas']['UpdateTagCommand'];
          'text/json': components['schemas']['UpdateTagCommand'];
          'application/*+json': components['schemas']['UpdateTagCommand'];
        };
      };
      responses: {
        /** @description OK */
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiResponseOfTagResponse'];
            'application/json': components['schemas']['ApiResponseOfTagResponse'];
            'text/json': components['schemas']['ApiResponseOfTagResponse'];
          };
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    post?: never;
    delete: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
          version: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        /** @description No Content */
        204: {
          headers: {
            [name: string]: unknown;
          };
          content?: never;
        };
        /** @description Bad Request */
        400: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Unauthorized */
        401: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Forbidden */
        403: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Not Found */
        404: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Conflict */
        409: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'text/plain': components['schemas']['ApiProblemDetails'];
            'application/json': components['schemas']['ApiProblemDetails'];
            'text/json': components['schemas']['ApiProblemDetails'];
          };
        };
        /** @description Internal Server Error */
        500: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            'application/problem+json': components['schemas']['ApiProblemDetails'];
          };
        };
      };
    };
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    ApiProblemDetails: {
      type?: null | string;
      title?: null | string;
      /** Format: int32 */
      status?: null | number;
      detail?: null | string;
      instance?: null | string;
      code?: null | string;
      traceId?: null | string;
      correlationId?: null | string;
      errors?: null | {
        [key: string]: components['schemas']['FieldError'][];
      };
    };
    ApiResponseOfAppointmentResponse: {
      data: null | components['schemas']['AppointmentResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfCategoryResponse: {
      data: null | components['schemas']['CategoryResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfClientResponse: {
      data: null | components['schemas']['ClientResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfIReadOnlyListOfAppointmentOverlapResponse: {
      data: null | components['schemas']['AppointmentOverlapResponse'][];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfPagedResultOfCategoryResponse: {
      data: null | components['schemas']['PagedResultOfCategoryResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfPagedResultOfClientListItemResponse: {
      data: null | components['schemas']['PagedResultOfClientListItemResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfPagedResultOfServiceResponse: {
      data: null | components['schemas']['PagedResultOfServiceResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfPagedResultOfTagResponse: {
      data: null | components['schemas']['PagedResultOfTagResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfServiceResponse: {
      data: null | components['schemas']['ServiceResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    ApiResponseOfTagResponse: {
      data: null | components['schemas']['TagResponse'];
      success?: boolean;
      /** Format: date-time */
      timestamp?: string;
      traceId?: null | string;
      correlationId?: null | string;
    };
    AppointmentClientSummary: {
      /** Format: uuid */
      id: string;
      fullName: string;
    };
    /** @enum {unknown} */
    AppointmentModality: 'inPerson' | 'online';
    AppointmentOverlapResponse: {
      /** Format: uuid */
      id: string;
      /** Format: int32 */
      code: number;
      client: components['schemas']['AppointmentClientSummary'];
      service: components['schemas']['AppointmentServiceSummary'];
      /** Format: date-time */
      startsAt: string;
      /** Format: date-time */
      endsAt: string;
    };
    AppointmentResponse: {
      /** Format: uuid */
      id: string;
      /** Format: int32 */
      code: number;
      client: components['schemas']['AppointmentClientSummary'];
      service: components['schemas']['AppointmentServiceSummary'];
      /** Format: date-time */
      startsAt: string;
      /** Format: date-time */
      endsAt: string;
      modality: components['schemas']['AppointmentModality'];
      status: components['schemas']['AppointmentStatus'];
      /** Format: int32 */
      beforeMinutes: number;
      /** Format: int32 */
      afterMinutes: number;
      /** Format: double */
      price: number;
      /** Format: double */
      maxDiscountPercentage: number;
      notes: null | string;
    };
    AppointmentServiceSummary: {
      /** Format: uuid */
      id: string;
      name: string;
    };
    /** @enum {unknown} */
    AppointmentStatus: 'scheduled';
    BufferTime: {
      /** Format: int32 */
      beforeMinutes?: number;
      /** Format: int32 */
      afterMinutes?: number;
    };
    CategoryResponse: {
      /**
       * Format: uuid
       * @description ID da categoria em formato UUID. Use como categoryId em create_service e update_service.
       */
      id: string;
      /** @description Nome da categoria, com até 60 caracteres. */
      name: string;
    };
    ClientListItemResponse: {
      /** Format: uuid */
      id: string;
      fullName: string;
      /** Format: date */
      birthDate: null | Date;
      phone: null | string;
      email: null | string;
      cpf: null | string;
      status: components['schemas']['Status'];
      tags: components['schemas']['TagSummary'][];
    };
    ClientResponse: {
      /** Format: uuid */
      id: string;
      fullName: string;
      /** Format: date */
      birthDate: null | Date;
      phone: null | string;
      email: null | string;
      cpf: null | string;
      administrativeNotes: null | string;
      status: components['schemas']['Status'];
      guardians: components['schemas']['GuardianResponse'][];
      referenceContacts: components['schemas']['ReferenceContactResponse'][];
      tags: components['schemas']['TagSummary'][];
    };
    /** @enum {unknown} */
    ContactPurpose: 'emergency' | 'operationalSupport' | 'dailyCommunication';
    CreateAppointmentCommand: {
      /**
       * Format: uuid
       * @description ID do cliente ativo em formato UUID.
       */
      clientId: string;
      /**
       * Format: uuid
       * @description ID do serviço ativo em formato UUID.
       */
      serviceId: string;
      /**
       * Format: date-time
       * @description Dia e hora do agendamento como instante em UTC (por exemplo 2026-12-10T17:00:00Z). Aceita horário passado ou futuro, até 5 anos de distância.
       */
      startsAt: string;
      modality?: null | components['schemas']['AppointmentModality'];
      /** @description Observação curta da equipe sobre o agendamento, com até 500 caracteres. Omita se não houver. */
      notes?: null | string;
    };
    CreateCategoryCommand: {
      name: string;
    };
    CreateClientCommand: {
      /** @description Nome completo do cliente, de 2 a 150 caracteres. */
      fullName: string;
      /**
       * Format: date
       * @description Data de nascimento no formato AAAA-MM-DD, no passado e com até 120 anos. Menores de 18 anos exigem ao menos um responsável. Omita se não souber.
       */
      birthDate?: null | Date;
      /** @description Telefone com 8 a 15 dígitos, sem exigir DDD ou código de país. Aceita + no início, espaços, parênteses e hífen na formatação, com até 20 caracteres. Omita se não houver. */
      phone?: null | string;
      /** @description E-mail com até 254 caracteres. Não pode já estar em uso por outro cliente ativo. Omita se não houver. */
      email?: null | string;
      /** @description CPF com 11 dígitos válidos, com ou sem pontos e hífen. Não pode já estar cadastrado. Omita se não houver. */
      cpf?: null | string;
      /** @description Lembrete operacional curto da equipe sobre como lidar com o cadastro, como preferência de horário ou de canal de contato, com até 500 caracteres. Não é espaço para informações adicionais sobre a pessoa: os dados dela têm campo próprio ou não pertencem ao cadastro. Omita se não houver. */
      administrativeNotes?: null | string;
      /** @description Responsáveis pelo cliente, até 10. Obrigatório ao menos um para menores de 18 anos. Omita se não houver. */
      guardians?: null | components['schemas']['GuardianInput'][];
      /** @description Pessoas de referência do cliente, até 10, cada uma com ao menos uma finalidade. Omita se não houver. */
      referenceContacts?: null | components['schemas']['ReferenceContactInput'][];
      /** @description IDs das etiquetas do cliente, até 20 e sem repetição. Omita se não houver. */
      tagIds?: null | string[];
    };
    CreateServiceCommand: {
      /** @description Nome do serviço, obrigatório, com até 80 caracteres. Espaços nas extremidades são removidos. Deve ser único na empresa, inclusive entre serviços inativos, sem diferenciar maiúsculas e minúsculas. */
      name: string;
      /** @description Descrição do serviço em texto, com até 500 caracteres. Opcional: ausente, null, vazia ou só espaços cria o serviço sem descrição. */
      description: null | string;
      /** @description Duração do atendimento que o paciente vê, em minutos inteiros: minMinutes é a mínima (pelo menos 1), defaultMinutes é a padrão e maxMinutes é a máxima. Os três são obrigatórios e devem respeitar mínima <= padrão <= máxima. A máxima somada ao preparo e ao intervalo não pode ultrapassar 1440 minutos. */
      duration: components['schemas']['ServiceDuration'];
      /** @description Precificação: price é o preço obrigatório em reais, de 0 a 99999999.99; maxDiscountPercentage é o desconto máximo permitido, de 0 a 100 por cento. Ambos aceitam até 2 casas decimais. Desconto ausente ou null significa sem desconto. Envie números JSON, sem símbolos de moeda. */
      pricing: components['schemas']['Pricing'];
      /**
       * Format: uuid
       * @description ID da categoria em formato UUID. Opcional: use um ID de list_categories. Ausente ou null cria o serviço sem categoria. Um ID que não existe na empresa recusa a criação.
       */
      categoryId: null | string;
      /** @description IDs das etiquetas em formato UUID, sem repetição. Opcional: use os IDs de list_tags. Ausente, null ou [] cria o serviço sem etiquetas. Um ID que não existe na empresa recusa a criação. */
      tagIds: null | string[];
      /** @description Modalidades do serviço: attendsInPerson indica atendimento presencial e attendsOnline indica atendimento online. Informe ambos como booleanos JSON; ao menos um deve ser verdadeiro. */
      modality: components['schemas']['ServiceModality'];
      bufferTime?: null | components['schemas']['BufferTime'];
      patientGuidance?: null | components['schemas']['PatientGuidance'];
      /**
       * Format: int32
       * @description Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null significa serviço avulso, sem retorno sugerido.
       */
      returnSuggestionDays?: null | number;
    };
    CreateTagCommand: {
      name: string;
      color: string;
      description?: null | string;
    };
    FieldError: {
      code?: string;
      message?: string;
      meta?: null | {
        [key: string]: string;
      };
    };
    GuardianInput: {
      /** @description Nome do responsável, de 2 a 150 caracteres. */
      name: string;
      /** @description Vínculo do responsável com o cliente, como mãe, pai ou tutor, com até 60 caracteres. */
      relationship: string;
      /** @description Telefone do responsável, no mesmo formato do telefone do cliente. Omita se não houver. */
      phone?: null | string;
      /** @description CPF do responsável, no mesmo formato do CPF do cliente. Omita se não houver. */
      cpf?: null | string;
    };
    GuardianResponse: {
      /** Format: uuid */
      id: string;
      name: string;
      relationship: string;
      phone: null | string;
      cpf: null | string;
    };
    PagedResultOfCategoryResponse: {
      items: components['schemas']['CategoryResponse'][];
      /** Format: int32 */
      totalCount: number;
      /** Format: int32 */
      page: number;
      /** Format: int32 */
      pageSize: number;
    };
    PagedResultOfClientListItemResponse: {
      items: components['schemas']['ClientListItemResponse'][];
      /** Format: int32 */
      totalCount: number;
      /** Format: int32 */
      page: number;
      /** Format: int32 */
      pageSize: number;
    };
    PagedResultOfServiceResponse: {
      items: components['schemas']['ServiceResponse'][];
      /** Format: int32 */
      totalCount: number;
      /** Format: int32 */
      page: number;
      /** Format: int32 */
      pageSize: number;
    };
    PagedResultOfTagResponse: {
      items: components['schemas']['TagResponse'][];
      /** Format: int32 */
      totalCount: number;
      /** Format: int32 */
      page: number;
      /** Format: int32 */
      pageSize: number;
    };
    PatientGuidance: {
      before?: null | string;
      after?: null | string;
    };
    Pricing: {
      /** Format: double */
      price: number;
      /** Format: double */
      maxDiscountPercentage?: number;
    };
    ReferenceContactInput: {
      /** @description Nome da pessoa de referência, de 2 a 150 caracteres. */
      name: string;
      /** @description Vínculo da pessoa de referência com o cliente, com até 60 caracteres. */
      relationship: string;
      /** @description Finalidades do contato, ao menos uma: emergency (emergência), operationalSupport (apoio operacional) ou dailyCommunication (comunicação diária). */
      purposes: null | components['schemas']['ContactPurpose'][];
      /** @description Telefone da pessoa de referência, no mesmo formato do telefone do cliente. Omita se não houver. */
      phone?: null | string;
    };
    ReferenceContactResponse: {
      /** Format: uuid */
      id: string;
      name: string;
      relationship: string;
      phone: null | string;
      purposes: components['schemas']['ContactPurpose'][];
    };
    ServiceDuration: {
      /** Format: int32 */
      minMinutes: number;
      /** Format: int32 */
      defaultMinutes: number;
      /** Format: int32 */
      maxMinutes: number;
    };
    ServiceModality: {
      attendsInPerson: boolean;
      attendsOnline: boolean;
    };
    ServiceResponse: {
      /**
       * Format: uuid
       * @description ID do serviço em formato UUID. É o identificador para consultar, editar, desativar e reativar; não use o código.
       */
      id: string;
      /**
       * Format: int32
       * @description Código numérico do serviço na empresa, só para exibição e conferência. Não é aceito como identificador nas ferramentas.
       */
      code: number;
      /** @description Nome do serviço, com até 80 caracteres. */
      name: string;
      /** @description Descrição do serviço, com até 500 caracteres. Null quando não há descrição. */
      description: null | string;
      /** @description Duração do atendimento que o paciente vê, em minutos: minMinutes, defaultMinutes e maxMinutes. */
      duration: components['schemas']['ServiceDuration'];
      /** @description Tempo bloqueado na agenda do profissional, em minutos: beforeMinutes é o preparo antes e afterMinutes é o intervalo depois. O paciente não os vê. Zero quando não há. */
      bufferTime: components['schemas']['BufferTime'];
      /** @description Preço em reais (price) e desconto máximo permitido em porcentagem (maxDiscountPercentage). Desconto zero significa sem desconto. */
      pricing: components['schemas']['Pricing'];
      /**
       * Format: uuid
       * @description ID da categoria do serviço em formato UUID. Null quando o serviço não tem categoria. O nome está em categoryName.
       */
      categoryId: null | string;
      /** @description Nome da categoria do serviço. Null quando o serviço não tem categoria. */
      categoryName: null | string;
      /** @description Etiquetas do serviço, ordenadas por nome, cada uma com id, name e color. Lista vazia quando não há etiquetas. */
      tags: components['schemas']['TagSummary'][];
      /** @description Situação do serviço: active (disponível para agendamento) ou inactive (indisponível). Mude com deactivate_service e reactivate_service. */
      status: components['schemas']['Status'];
      /** @description Modalidades de atendimento: attendsInPerson (presencial) e attendsOnline (online). Ao menos uma é verdadeira. */
      modality: components['schemas']['ServiceModality'];
      /** @description Orientações ao paciente em texto simples: before é a orientação antes e after é a orientação depois do procedimento. Cada campo é null quando não há a orientação. */
      patientGuidance: components['schemas']['PatientGuidance'];
      /**
       * Format: int32
       * @description Em quantos dias após o atendimento o retorno é sugerido. Null significa serviço avulso, sem retorno sugerido.
       */
      returnSuggestionDays: null | number;
    };
    /** @enum {unknown} */
    Status: 'active' | 'inactive';
    TagResponse: {
      /** Format: uuid */
      id: string;
      name: string;
      color: string;
      description: null | string;
    };
    TagSummary: {
      /**
       * Format: uuid
       * @description ID da etiqueta em formato UUID, o mesmo de list_tags.
       */
      id: string;
      /** @description Nome da etiqueta. */
      name: string;
      /** @description Cor da etiqueta em hexadecimal. */
      color: string;
    };
    UpdateCategoryCommand: {
      /** Format: uuid */
      categoryId: string;
      name: string;
    };
    UpdateClientCommand: {
      /**
       * Format: uuid
       * @description ID do cliente a editar, em formato UUID. Use o valor do campo id do cliente.
       */
      clientId: string;
      /** @description Nome completo final do cliente, de 2 a 150 caracteres. */
      fullName: string;
      /**
       * Format: date
       * @description Data de nascimento final no formato AAAA-MM-DD, no passado e com até 120 anos. Menores de 18 anos exigem ao menos um responsável. Envie null para ficar sem data.
       */
      birthDate: null | Date;
      /** @description Telefone final com 8 a 15 dígitos, sem exigir DDD ou código de país. Aceita + no início, espaços, parênteses e hífen na formatação, com até 20 caracteres. Envie null para ficar sem telefone. */
      phone: null | string;
      /** @description E-mail final com até 254 caracteres. Não pode já estar em uso por outro cliente ativo. Envie null para ficar sem e-mail. */
      email: null | string;
      /** @description CPF final com 11 dígitos válidos, com ou sem pontos e hífen. Não pode já estar cadastrado em outro cliente. Envie null para ficar sem CPF. */
      cpf: null | string;
      /** @description Lembrete operacional curto final da equipe sobre como lidar com o cadastro, como preferência de horário ou de canal de contato, com até 500 caracteres. Não é espaço para informações adicionais sobre a pessoa: os dados dela têm campo próprio ou não pertencem ao cadastro. Envie null para ficar sem observações. */
      administrativeNotes: null | string;
      /** @description Lista final de responsáveis, até 10. Substitui a lista atual: envie todos os que devem permanecer. Envie null ou lista vazia para remover todos. Obrigatório ao menos um para menores de 18 anos. */
      guardians: null | components['schemas']['UpdateGuardianInput'][];
      /** @description Lista final de pessoas de referência, até 10, cada uma com ao menos uma finalidade. Substitui a lista atual: envie todas as que devem permanecer. Envie null ou lista vazia para remover todas. */
      referenceContacts: null | components['schemas']['UpdateReferenceContactInput'][];
      /** @description Lista final de IDs de etiquetas, até 20 e sem repetição. Substitui a lista atual: envie todas as que devem permanecer. Envie null ou lista vazia para remover todas. */
      tagIds: null | string[];
    };
    UpdateGuardianInput: {
      /** @description Nome do responsável, de 2 a 150 caracteres. */
      name: string;
      /** @description Vínculo do responsável com o cliente, como mãe, pai ou tutor, com até 60 caracteres. */
      relationship: string;
      /** @description Telefone do responsável, no mesmo formato do telefone do cliente. Envie null se não houver. */
      phone: null | string;
      /** @description CPF do responsável, no mesmo formato do CPF do cliente. Envie null se não houver. */
      cpf: null | string;
    };
    UpdateReferenceContactInput: {
      /** @description Nome da pessoa de referência, de 2 a 150 caracteres. */
      name: string;
      /** @description Vínculo da pessoa de referência com o cliente, com até 60 caracteres. */
      relationship: string;
      /** @description Telefone da pessoa de referência, no mesmo formato do telefone do cliente. Envie null se não houver. */
      phone: null | string;
      /** @description Finalidades do contato, ao menos uma: emergency (emergência), operationalSupport (apoio operacional) ou dailyCommunication (comunicação diária). */
      purposes: null | components['schemas']['ContactPurpose'][];
    };
    UpdateServiceCommand: {
      /**
       * Format: uuid
       * @description ID do serviço em formato UUID. Use o campo id retornado por get_service_by_id ou list_services, não o código. Identifica o cadastro que será editado.
       */
      serviceId: string;
      /** @description Nome final do serviço, obrigatório, com até 80 caracteres. Espaços nas extremidades são removidos. Deve ser único na empresa, inclusive entre serviços inativos, sem diferenciar maiúsculas e minúsculas. */
      name: string;
      /** @description Descrição final do serviço em texto, com até 500 caracteres. Ausente, null, vazia ou só espaços remove a descrição atual. */
      description: null | string;
      /** @description Duração do atendimento que o paciente vê, em minutos inteiros: minMinutes é a mínima (pelo menos 1), defaultMinutes é a padrão e maxMinutes é a máxima. Os três são obrigatórios e devem respeitar mínima <= padrão <= máxima. A máxima somada ao preparo e ao intervalo não pode ultrapassar 1440 minutos. */
      duration: components['schemas']['ServiceDuration'];
      /** @description Precificação final: price é o preço obrigatório em reais, de 0 a 99999999.99; maxDiscountPercentage é o desconto máximo permitido, de 0 a 100 por cento. Ambos aceitam até 2 casas decimais. Desconto ausente ou null volta a zero. Envie números JSON, sem símbolos de moeda. */
      pricing: components['schemas']['Pricing'];
      /**
       * Format: uuid
       * @description ID da categoria final em formato UUID. Use um ID de list_categories. Ausente ou null remove a categoria atual.
       */
      categoryId: null | string;
      /** @description IDs das etiquetas finais em formato UUID, sem repetição. Use os IDs de list_tags. Ausente ou null preserva as etiquetas atuais; [] remove todas; uma lista substitui todas pelas informadas. */
      tagIds: null | string[];
      /** @description Modalidades finais do serviço: attendsInPerson indica atendimento presencial e attendsOnline indica atendimento online. Informe ambos como booleanos JSON; ao menos um deve ser verdadeiro. */
      modality: components['schemas']['ServiceModality'];
      bufferTime?: null | components['schemas']['BufferTime'];
      patientGuidance?: null | components['schemas']['PatientGuidance'];
      /**
       * Format: int32
       * @description Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null torna o serviço avulso, sem retorno sugerido.
       */
      returnSuggestionDays?: null | number;
    };
    UpdateTagCommand: {
      /** Format: uuid */
      tagId: string;
      name: string;
      color: string;
      description: null | string;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
