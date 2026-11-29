namespace Admin.SharedKernel.ValueObjects;

// "Precificação": a price and the largest discount allowed on it.
public sealed record Pricing : IObjectValueObject<Pricing>
{
    public const decimal MaxPrice = 99_999_999.99m;
    public const decimal MaxDiscountLimit = 100m;
    public const int Scale = 2;

    public const string PriceRequired = "Informe o preço.";
    public const string PriceNegative = "O preço não pode ser negativo.";
    public const string PriceTooPrecise = "O preço deve ter no máximo 8 dígitos inteiros e 2 casas decimais.";
    public const string DiscountOutOfRange = "O desconto máximo deve ser entre 0 e 100.";
    public const string DiscountTooPrecise = "O desconto máximo deve ter no máximo 2 casas decimais.";

    public decimal Price { get; }
    public decimal MaxDiscountPercentage { get; }

    private Pricing(decimal price, decimal maxDiscountPercentage)
    {
        Price = price;
        MaxDiscountPercentage = maxDiscountPercentage;
    }

    // The lowest price the owner accepts: the price less the largest discount, in whole centavos.
    public decimal MinimumPrice =>
        decimal.Round(Price * (100 - MaxDiscountPercentage) / 100, Scale, MidpointRounding.AwayFromZero);

    public bool AllowsDiscount(decimal percentage) => percentage >= 0 && percentage <= MaxDiscountPercentage;

    public static ParseResult<Pricing> Create(decimal? price, decimal? maxDiscountPercentage = null)
    {
        if (price is not { } value)
        {
            return ParseResult<Pricing>.Failure(PriceRequired);
        }

        if (value < 0)
        {
            return ParseResult<Pricing>.Failure(PriceNegative);
        }

        if (value > MaxPrice || !HasValidScale(value))
        {
            return ParseResult<Pricing>.Failure(PriceTooPrecise);
        }

        var discount = maxDiscountPercentage ?? 0m;

        if (discount < 0 || discount > MaxDiscountLimit)
        {
            return ParseResult<Pricing>.Failure(DiscountOutOfRange);
        }

        if (!HasValidScale(discount))
        {
            return ParseResult<Pricing>.Failure(DiscountTooPrecise);
        }

        return ParseResult<Pricing>.Success(new Pricing(value, discount));
    }

    private static bool HasValidScale(decimal amount) => decimal.Round(amount, Scale) == amount;
}
