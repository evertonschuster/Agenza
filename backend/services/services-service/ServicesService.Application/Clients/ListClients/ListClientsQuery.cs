using System.ComponentModel;
using Admin.SharedKernel;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Clients.ListClients;

public sealed record ListClientsQuery(
    [property: Description("Trecho do nome, do e-mail, do CPF ou do telefone do cliente. CPF e telefone aceitam busca com ou sem máscara; o telefone aceita trechos de 1 a 15 dígitos, sem inferir DDD ou código do país. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades.")]
    SearchText? Search = null,
    [property: Description("Situação do cliente: active (somente ativos), inactive (somente inativos) ou all (todos). Ausente lista todos.")]
    StatusFilter? Status = null,
    [property: Description("ID de uma etiqueta em formato UUID para filtrar os clientes. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados.")]
    Guid? TagId = null,
    [property: Description("Mês de aniversário, de 1 (janeiro) a 12 (dezembro), independentemente do ano de nascimento. Clientes sem data de nascimento ficam fora deste filtro; nascidos em 29 de fevereiro aparecem em fevereiro. Omita ou envie null para qualquer mês.")]
    int? BirthdayMonth = null,
    [property: Description("Identificadores dos clientes a retornar, repetindo o parâmetro (ids=...&ids=...). Ausente ou vazio não aplica filtro. Identificadores inexistentes são ignorados. Combina com os demais filtros e com a paginação. Limite de 100 identificadores.")]
    IReadOnlyList<Guid>? Ids = null) : PagedQuery, IQuery<PagedResult<ClientListItemResponse>>
{
    public ClientListFilter ToFilter()
    {
        var text = Search?.Value;
        var cpfDigits = CpfDigitsOf(text);
        var phoneDigits = PhoneDigitsOf(text);
        var status = Status.ToStatus(defaultFilter: StatusFilter.All);

        return new ClientListFilter(Page, PageSize, text, cpfDigits, status, phoneDigits, TagId, BirthdayMonth, Ids);
    }

    private static string? CpfDigitsOf(string? text)
    {
        if (text is null)
        {
            return null;
        }

        var digits = CpfNumber.StripMask(text);
        if (digits.Length == 0 || digits.Length > CpfNumber.Length || !digits.All(char.IsAsciiDigit))
        {
            return null;
        }

        return digits;
    }

    private static string? PhoneDigitsOf(string? text)
    {
        if (text is null || text.LastIndexOf('+') > 0
            || !text.All(character => char.IsAsciiDigit(character) || char.IsWhiteSpace(character) || character is '+' or '(' or ')' or '-'))
        {
            return null;
        }

        var digits = new string(text.Where(char.IsAsciiDigit).ToArray());
        return digits.Length is > 0 and <= 15 ? digits : null;
    }
}
