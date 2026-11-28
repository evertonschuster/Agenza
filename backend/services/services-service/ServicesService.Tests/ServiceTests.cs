namespace ServicesService.Tests;

public class ServiceTests
{
    private static Service CreateValidService(Guid? categoryId = null) =>
        Service.Create(Guid.NewGuid(), 1, new ServiceData("Haircut", "A classic cut", ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, categoryId, ServiceModality.InPersonOnly)).Value;

    [Fact]
    public void Create_WithValidValues_TrimsAndSets()
    {
        var id = Guid.NewGuid();
        var categoryId = Guid.NewGuid();

        var result = Service.Create(id, 7, new ServiceData("  Haircut  ", "  A classic cut  ", ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, categoryId, ServiceModality.InPersonOnly));

        result.IsSuccess.Should().BeTrue();
        var service = result.Value;
        service.Id.Should().Be(id);
        service.TenantId.Should().Be(Guid.Empty);
        service.Code.Should().Be(7);
        service.Name.Should().Be("Haircut");
        service.Description.Should().Be("A classic cut");
        service.Duration.DefaultMinutes.Should().Be(30);
        service.Duration.MinMinutes.Should().Be(15);
        service.Duration.MaxMinutes.Should().Be(60);
        service.Pricing.Price.Should().Be(45.50m);
        service.Pricing.MaxDiscountPercentage.Should().Be(10m);
        service.CategoryId.Should().Be(categoryId);
        service.Tags.Should().BeEmpty();
    }

    [Fact]
    public void Create_WithNoCategory_LeavesCategoryIdNull()
    {
        var service = CreateValidService();

        service.CategoryId.Should().BeNull();
    }

    [Fact]
    public void AssignTenant_WithValidTenant_SetsTenantId()
    {
        var service = CreateValidService();
        var tenantId = Guid.NewGuid();

        service.AssignTenant(tenantId);

        service.TenantId.Should().Be(tenantId);
    }

    [Fact]
    public void AssignTenant_WithEmptyTenant_Throws()
    {
        var service = CreateValidService();

        var act = () => service.AssignTenant(Guid.Empty);

        act.Should().Throw<InvalidOperationException>();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_WithBlankDescription_StoresNull(string? description)
    {
        var result = Service.Create(Guid.NewGuid(), 1, new ServiceData("Haircut", description, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly));

        result.IsSuccess.Should().BeTrue();
        result.Value.Description.Should().BeNull();
    }

    [Fact]
    public void Update_WithValidValues_ReplacesEveryFieldExceptCode()
    {
        var service = CreateValidService();
        var categoryId = Guid.NewGuid();

        var result = service.Update(new ServiceData("  Deep Tissue Massage  ", null, ServiceDuration.Create(60, 90, 120).Value, ScheduleBuffer.None, ServicePricing.Create(90.00m, 25m).Value, categoryId, ServiceModality.InPersonOnly, null, null));

        result.IsSuccess.Should().BeTrue();
        service.Name.Should().Be("Deep Tissue Massage");
        service.Description.Should().BeNull();
        service.Duration.DefaultMinutes.Should().Be(90);
        service.Duration.MinMinutes.Should().Be(60);
        service.Duration.MaxMinutes.Should().Be(120);
        service.Pricing.Price.Should().Be(90.00m);
        service.Pricing.MaxDiscountPercentage.Should().Be(25m);
        service.CategoryId.Should().Be(categoryId);
        service.Code.Should().Be(1);
    }

    [Fact]
    public void Create_WithEmptyName_ReturnsFailure()
    {
        var result = Service.Create(Guid.NewGuid(), 1, new ServiceData("   ", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.Invalid");
    }

    [Fact]
    public void Create_WithNameOverMaxLength_ReturnsFailure()
    {
        var result = Service.Create(Guid.NewGuid(), 1, new ServiceData(new string('x', Service.NameMaxLength + 1), null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.Invalid");
    }

    [Fact]
    public void Create_WithDescriptionOverMaxLength_ReturnsFailure()
    {
        var result = Service.Create(Guid.NewGuid(), 1, new ServiceData("Haircut", new string('x', Service.DescriptionMaxLength + 1), ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.Invalid");
    }

    [Fact]
    public void Update_WithEmptyName_ReturnsFailure()
    {
        var service = CreateValidService();

        var result = service.Update(new ServiceData("   ", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly, null, null));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.Invalid");
    }

    [Fact]
    public void Update_WhenValidationFailsOnALaterField_LeavesEveryFieldUnchanged()
    {
        var categoryId = Guid.NewGuid();
        var service = CreateValidService(categoryId);
        var originalCategoryId = service.CategoryId;
        var originalName = service.Name;
        var originalDescription = service.Description;
        var originalDuration = service.Duration.DefaultMinutes;
        var originalMinDuration = service.Duration.MinMinutes;
        var originalMaxDuration = service.Duration.MaxMinutes;
        var originalPrice = service.Pricing.Price;
        var originalMaxDiscountPercentage = service.Pricing.MaxDiscountPercentage;

        // ReturnSuggestionDays is the last field validated by Update - if the
        // entity were mutated field-by-field instead of atomically, every
        // field validated before it (name, description, duration, pricing)
        // would already be overwritten by the time this fails.
        var result = service.Update(new ServiceData("Deep Tissue Massage", null, ServiceDuration.Create(60, 90, 120).Value, ScheduleBuffer.None, ServicePricing.Create(90.00m, 10m).Value, Guid.NewGuid(), ServiceModality.InPersonOnly, null, 731));

        result.IsFailure.Should().BeTrue();
        service.CategoryId.Should().Be(originalCategoryId);
        service.Name.Should().Be(originalName);
        service.Description.Should().Be(originalDescription);
        service.Duration.DefaultMinutes.Should().Be(originalDuration);
        service.Duration.MinMinutes.Should().Be(originalMinDuration);
        service.Duration.MaxMinutes.Should().Be(originalMaxDuration);
        service.Pricing.Price.Should().Be(originalPrice);
        service.Pricing.MaxDiscountPercentage.Should().Be(originalMaxDiscountPercentage);
    }

    [Fact]
    public void SetTags_ReplacesTheTagCollection()
    {
        var service = CreateValidService();
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;

        service.SetTags([tag]);

        service.Tags.Should().ContainSingle().Which.Should().Be(tag);
    }

    [Fact]
    public void SetTags_CalledAgain_ReplacesThePreviousTags()
    {
        var service = CreateValidService();
        var firstTag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var secondTag = Tag.Create(Guid.NewGuid(), "Returning", TagColor.Create("#ef4444").Value, null).Value;
        service.SetTags([firstTag]);

        service.SetTags([secondTag]);

        service.Tags.Should().ContainSingle().Which.Should().Be(secondTag);
    }

    [Fact]
    public void MarkCreated_SetsCreatedAtAndCreatedBy()
    {
        var service = CreateValidService();
        var actorId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        service.MarkCreated(actorId, now);

        service.CreatedAt.Should().Be(now);
        service.CreatedBy.Should().Be(actorId);
    }

    [Fact]
    public void MarkDeleted_SetsDeletedAtAndDeletedByAndIsDeleted()
    {
        var service = CreateValidService();
        var actorId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        service.IsDeleted.Should().BeFalse();

        service.MarkDeleted(actorId, now);

        service.DeletedAt.Should().Be(now);
        service.DeletedBy.Should().Be(actorId);
        service.IsDeleted.Should().BeTrue();
    }

    private static DomainResult<Service> CreateWith(string? instructions = null, int? returnDays = null) =>
        Service.Create(Guid.NewGuid(), 1, new ServiceData("Consulta", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly, instructions, returnDays));

    private static DomainResult Update(Service service, string? instructions, int? returnDays) =>
        service.Update(new ServiceData("Consulta", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly, instructions, returnDays));

    [Fact]
    public void Create_SemOrientacoesNemRetorno_FicaSemOrientacoesEAvulso()
    {
        var service = CreateWith().Value;

        service.PatientInstructions.Should().BeNull();
        service.ReturnSuggestionDays.Should().BeNull();
    }

    [Fact]
    public void Create_ComOrientacoesERetorno_GuardaOsValoresComTrim()
    {
        var service = CreateWith("  Venha em jejum de 8 horas.  ", 30).Value;

        service.PatientInstructions.Should().Be("Venha em jejum de 8 horas.");
        service.ReturnSuggestionDays.Should().Be(30);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComOrientacoesEmBranco_GuardaNulo(string instructions)
    {
        CreateWith(instructions).Value.PatientInstructions.Should().BeNull();
    }

    [Fact]
    public void Create_ComOrientacoesNoLimite_Passa()
    {
        CreateWith(new string('x', Service.PatientInstructionsMaxLength)).IsSuccess.Should().BeTrue();
    }

    [Fact]
    public void Create_ComOrientacoesAcimaDoLimite_Falha()
    {
        var result = CreateWith(new string('x', Service.PatientInstructionsMaxLength + 1));

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.PatientInstructionsTooLong);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(730)]
    public void Create_ComRetornoNosLimites_Passa(int days)
    {
        CreateWith(returnDays: days).Value.ReturnSuggestionDays.Should().Be(days);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(731)]
    public void Create_ComRetornoForaDoLimite_Falha(int days)
    {
        var result = CreateWith(returnDays: days);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.ReturnSuggestionInvalid);
    }

    [Fact]
    public void Update_ComNulos_RemoveOrientacoesETornaAvulso()
    {
        var service = CreateWith("Orientação", 30).Value;

        Update(service, null, null).IsSuccess.Should().BeTrue();

        service.PatientInstructions.Should().BeNull();
        service.ReturnSuggestionDays.Should().BeNull();
    }

    [Fact]
    public void Update_ComOrientacoesEmBranco_RemoveAsOrientacoes()
    {
        var service = CreateWith("Orientação").Value;

        Update(service, "   ", null).IsSuccess.Should().BeTrue();

        service.PatientInstructions.Should().BeNull();
    }

    [Fact]
    public void Update_ComRetornoInvalido_NaoAlteraNada()
    {
        var service = CreateWith("Orientação", 30).Value;

        var result = service.Update(new ServiceData("Outro nome", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly, "Nova", 731));

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.ReturnSuggestionInvalid);
        service.Name.Should().Be("Consulta");
        service.PatientInstructions.Should().Be("Orientação");
        service.ReturnSuggestionDays.Should().Be(30);
    }

    private static ServiceData DataWith(ServiceDuration duration, ScheduleBuffer buffer) =>
        new("Consulta", null, duration, buffer, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly);

    [Fact]
    public void Create_SemPreparoNemIntervalo_NaoBloqueiaAgendaAlemDaDuracao()
    {
        var service = Service.Create(Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None)).Value;

        service.ScheduleBuffer.Should().Be(ScheduleBuffer.None);
        service.Duration.DefaultMinutes.Should().Be(30);
    }

    [Fact]
    public void Create_ComPreparoEIntervalo_GuardaOsDois()
    {
        var buffer = ScheduleBuffer.Create(10, 5).Value;

        var service = Service.Create(Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 60).Value, buffer)).Value;

        service.ScheduleBuffer.BeforeMinutes.Should().Be(10);
        service.ScheduleBuffer.AfterMinutes.Should().Be(5);
    }

    [Fact]
    public void Create_ComDuracaoMaximaMaisPreparoEIntervaloIgualAUmDia_Passa()
    {
        var result = Service.Create(
            Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 1320).Value, ScheduleBuffer.Create(60, 60).Value));

        result.IsSuccess.Should().BeTrue();
    }

    [Fact]
    public void Create_ComDuracaoMaximaMaisPreparoEIntervaloAcimaDeUmDia_Falha()
    {
        var result = Service.Create(
            Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 1440).Value, ScheduleBuffer.Create(0, 1).Value));

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.BlockedTimeTooLong);
    }

    [Fact]
    public void Update_ComTempoBloqueadoAcimaDeUmDia_NaoAlteraNada()
    {
        var service = Service.Create(Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.Create(5, 5).Value)).Value;

        var result = service.Update(DataWith(ServiceDuration.Create(15, 30, 1440).Value, ScheduleBuffer.Create(120, 0).Value));

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.BlockedTimeTooLong);
        service.Duration.MaxMinutes.Should().Be(60);
        service.ScheduleBuffer.BeforeMinutes.Should().Be(5);
    }

    [Fact]
    public void BlockedMinutes_SomaPreparoDuracaoEIntervalo()
    {
        Service.BlockedMinutes(50, ScheduleBuffer.Create(10, 5).Value).Should().Be(65);
    }

    [Fact]
    public void BlockedMinutes_SemPreparoNemIntervalo_EIgualADuracao()
    {
        Service.BlockedMinutes(50, ScheduleBuffer.None).Should().Be(50);
    }

    [Theory]
    [InlineData(1320, 60, 60, true)]
    [InlineData(1440, 0, 0, true)]
    [InlineData(1440, 1, 0, false)]
    [InlineData(1440, 0, 1, false)]
    [InlineData(1380, 60, 1, false)]
    public void FitsInOneDay_ConsideraADuracaoMaximaEOsDoisTempos(int max, int before, int after, bool expected)
    {
        var duration = ServiceDuration.Create(15, 30, max).Value;

        Service.FitsInOneDay(duration, ScheduleBuffer.Create(before, after).Value).Should().Be(expected);
    }

    [Fact]
    public void Create_SemDuracao_RetornaFalhaEmVezDeLancarExcecao()
    {
        var data = new ServiceData("Consulta", null, null!, ScheduleBuffer.None, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly);

        var result = Service.Create(Guid.NewGuid(), 1, data);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.DurationRequired);
    }

    [Fact]
    public void Update_SemDuracao_NaoAlteraNada()
    {
        var service = Service.Create(Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None)).Value;
        var data = new ServiceData("Outro nome", null, null!, ScheduleBuffer.None, ServicePricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly);

        var result = service.Update(data);

        result.Error.Should().Be(Service.DurationRequired);
        service.Name.Should().Be("Consulta");
    }

    [Fact]
    public void Create_SemPrecificacao_RetornaFalhaEmVezDeLancarExcecao()
    {
        var data = new ServiceData("Consulta", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, null!, null, ServiceModality.InPersonOnly);

        var result = Service.Create(Guid.NewGuid(), 1, data);

        result.Error.Should().Be(Service.PricingRequired);
    }

    [Fact]
    public void Create_GuardaAPrecificacaoInformada()
    {
        var pricing = ServicePricing.Create(200m, 15m).Value;

        var service = Service.Create(Guid.NewGuid(), 1, DataWith(ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None) with { Pricing = pricing }).Value;

        service.Pricing.Should().Be(pricing);
        service.Pricing.MinimumPrice.Should().Be(170m);
    }
}
