namespace ServicesService.Tests;

public class ServicePricingTests
{
    [Fact]
    public void Create_ComPrecoEDesconto_GuardaOsDois()
    {
        var result = ServicePricing.Create(200m, 15m);

        result.IsSuccess.Should().BeTrue();
        result.Value.Price.Should().Be(200m);
        result.Value.MaxDiscountPercentage.Should().Be(15m);
    }

    [Fact]
    public void Create_SemDesconto_NaoPermiteDesconto()
    {
        var result = ServicePricing.Create(200m);

        result.Value.MaxDiscountPercentage.Should().Be(0m);
        result.Value.AllowsDiscount(1m).Should().BeFalse();
    }

    [Fact]
    public void Create_SemPreco_PedeOPreco()
    {
        var result = ServicePricing.Create(null, 10m);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(ServicePricing.PriceRequired);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("10.5")]
    [InlineData("10.50")]
    [InlineData("99999999.99")]
    public void Create_ComPrecoValido_Passa(string price)
    {
        ServicePricing.Create(decimal.Parse(price, System.Globalization.CultureInfo.InvariantCulture)).IsSuccess.Should().BeTrue();
    }

    [Fact]
    public void Create_ComPrecoNegativo_Falha()
    {
        ServicePricing.Create(-0.01m).Error.Should().Be(ServicePricing.PriceNegative);
    }

    [Theory]
    [InlineData("10.005")]
    [InlineData("100000000.00")]
    public void Create_ComPrecoComCasasAMaisOuAcimaDoTeto_Falha(string price)
    {
        var amount = decimal.Parse(price, System.Globalization.CultureInfo.InvariantCulture);

        ServicePricing.Create(amount).Error.Should().Be(ServicePricing.PriceTooPrecise);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("100")]
    [InlineData("12.5")]
    public void Create_ComDescontoNoIntervalo_Passa(string discount)
    {
        var percentage = decimal.Parse(discount, System.Globalization.CultureInfo.InvariantCulture);

        ServicePricing.Create(100m, percentage).IsSuccess.Should().BeTrue();
    }

    [Theory]
    [InlineData("-0.01")]
    [InlineData("100.01")]
    public void Create_ComDescontoForaDoIntervalo_Falha(string discount)
    {
        var percentage = decimal.Parse(discount, System.Globalization.CultureInfo.InvariantCulture);

        ServicePricing.Create(100m, percentage).Error.Should().Be(ServicePricing.DiscountOutOfRange);
    }

    [Fact]
    public void Create_ComDescontoComCasasAMais_Falha()
    {
        ServicePricing.Create(100m, 99.999m).Error.Should().Be(ServicePricing.DiscountTooPrecise);
    }

    [Theory]
    [InlineData("200", "15", "170.00")]
    [InlineData("200", "0", "200.00")]
    [InlineData("200", "100", "0.00")]
    [InlineData("10.05", "10", "9.05")]
    [InlineData("0.10", "5", "0.10")]
    public void MinimumPrice_DescontaOMaximoEArredondaEmCentavos(string price, string discount, string expected)
    {
        var culture = System.Globalization.CultureInfo.InvariantCulture;
        var pricing = ServicePricing.Create(decimal.Parse(price, culture), decimal.Parse(discount, culture)).Value;

        pricing.MinimumPrice.Should().Be(decimal.Parse(expected, culture));
    }

    [Theory]
    [InlineData(0, true)]
    [InlineData(15, true)]
    [InlineData(15.01, false)]
    [InlineData(-1, false)]
    public void AllowsDiscount_AceitaAteODescontoMaximo(double percentage, bool expected)
    {
        ServicePricing.Create(200m, 15m).Value.AllowsDiscount((decimal)percentage).Should().Be(expected);
    }
}
