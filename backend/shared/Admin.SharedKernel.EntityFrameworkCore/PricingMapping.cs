namespace Admin.SharedKernel.EntityFrameworkCore;

internal sealed class PricingMapping : IObjectValueObjectMapping<Pricing>
{
    public void Configure(ObjectValueObjectBuilder<Pricing> builder) => builder
        .HasPrecision(pricing => pricing.Price, 10, Pricing.Scale)
        .HasPrecision(pricing => pricing.MaxDiscountPercentage, 5, Pricing.Scale);
}
