namespace ServicesService.Domain.ValueObjects;

// "Precificação": the price and the largest discount the owner allows on it.
public sealed record ServicePricing : IObjectValueObject<ServicePricing>
{
    public const decimal MaxPrice = 99_999_999.99m;
    public const decimal MaxDiscountLimit = 100m;
    public const int Scale = 2;

    public const string PriceRequired = "Informe o preço do serviço.";
    public const string PriceNegative = "O preço do serviço não pode ser negativo.";
    public const string PriceTooPrecise = "O preço deve ter no máximo 8 dígitos inteiros e 2 casas decimais.";
    public const string DiscountOutOfRange = "O desconto máximo do serviço deve ser entre 0 e 100.";
    public const string DiscountTooPrecise = "O desconto máximo deve ter no máximo 2 casas decimais.";

    public decimal Price { get; }
    public decimal MaxDiscountPercentage { get; }

    private ServicePricing(decimal price, decimal maxDiscountPercentage)
    {
        Price = price;
        MaxDiscountPercentage = maxDiscountPercentage;
    }

    // The lowest price the owner accepts: the price less the largest discount, in whole centavos.
    public decimal MinimumPrice =>
        decimal.Round(Price * (100 - MaxDiscountPercentage) / 100, Scale, MidpointRounding.AwayFromZero);

    public bool AllowsDiscount(decimal percentage) => percentage >= 0 && percentage <= MaxDiscountPercentage;

    public static ParseResult<ServicePricing> Create(decimal? price, decimal? maxDiscountPercentage = null)
    {
        if (price is not { } value)
        {
            return ParseResult<ServicePricing>.Failure(PriceRequired);
        }

        if (value < 0)
        {
            return ParseResult<ServicePricing>.Failure(PriceNegative);
        }

        if (value > MaxPrice || !HasValidScale(value))
        {
            return ParseResult<ServicePricing>.Failure(PriceTooPrecise);
        }

        var discount = maxDiscountPercentage ?? 0m;

        if (discount < 0 || discount > MaxDiscountLimit)
        {
            return ParseResult<ServicePricing>.Failure(DiscountOutOfRange);
        }

        if (!HasValidScale(discount))
        {
            return ParseResult<ServicePricing>.Failure(DiscountTooPrecise);
        }

        return ParseResult<ServicePricing>.Success(new ServicePricing(value, discount));
    }

    private static bool HasValidScale(decimal amount) => decimal.Round(amount, Scale) == amount;
}
