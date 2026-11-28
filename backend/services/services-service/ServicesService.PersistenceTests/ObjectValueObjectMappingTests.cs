namespace ServicesService.PersistenceTests;

public class ObjectValueObjectMappingTests
{
    [Fact]
    public void Modelo_MapeiaAsPartesDoCreateDoObjetoDeValorComoColunasDoDono()
    {
        using var context = PersistenceContext.Create(Guid.NewGuid().ToString(), Guid.NewGuid());

        var modality = context.Model.FindEntityType(typeof(Service))!.FindComplexProperty(nameof(Service.Modality))!;

        modality.ComplexType.GetProperties().Select(property => property.Name)
            .Should().BeEquivalentTo(nameof(ServiceModality.AttendsInPerson), nameof(ServiceModality.AttendsOnline));
        modality.ComplexType.GetProperties().Should().OnlyContain(property => !property.IsNullable);
        modality.IsNullable.Should().BeFalse();
    }

    [Fact]
    public void Modelo_NaoTrataOObjetoDeValorComoEntidade()
    {
        using var context = PersistenceContext.Create(Guid.NewGuid().ToString(), Guid.NewGuid());

        context.Model.FindEntityType(typeof(ServiceModality)).Should().BeNull();
    }
}
