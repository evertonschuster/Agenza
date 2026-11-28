namespace Admin.SharedKernel.Tests;

public class ObjectValueObjectsTests
{
    public sealed record Range : IObjectValueObject<Range>
    {
        private Range()
        {
        }

        public static ParseResult<Range> Create(int? from, int? to = null) => ParseResult<Range>.Success(new Range());
    }

    public sealed record NoCreate : IObjectValueObject<NoCreate>;

    [Fact]
    public void PartsOf_MarcaComoObrigatoriaApenasAParteSemValorPadrao()
    {
        var parts = ObjectValueObjects.PartsOf(typeof(Range));

        parts.Should().Equal(new ObjectPart("from", true), new ObjectPart("to", false));
    }

    [Fact]
    public void PartsOf_ReusaOResultadoJaCalculado()
    {
        ObjectValueObjects.PartsOf(typeof(Range)).Should().BeSameAs(ObjectValueObjects.PartsOf(typeof(Range)));
    }

    [Fact]
    public void InAssembly_ListaSomenteOsObjetosDeValor()
    {
        var types = ObjectValueObjects.InAssembly(typeof(ObjectValueObjectsTests).Assembly);

        types.Should().Contain(typeof(Range));
        types.Should().NotContain(typeof(ObjectValueObjectsTests));
    }

    [Fact]
    public void CreateOf_SemCreateUnico_Falha()
    {
        var act = () => ObjectValueObjects.CreateOf(typeof(NoCreate));

        act.Should().Throw<InvalidOperationException>();
    }
}

public class ValueObjectsInAssemblyTests
{
    [Fact]
    public void InAssembly_ListaOsObjetosDeValorDeDataDoAssembly()
    {
        DateValueObjects.InAssembly(typeof(BirthDate).Assembly).Should().Contain(typeof(BirthDate));
    }

    [Fact]
    public void InAssembly_ListaOsObjetosDeValorTextuaisDoAssembly()
    {
        StringValueObjects.InAssembly(typeof(RequiredName).Assembly).Should().Contain(typeof(RequiredName));
    }
}
