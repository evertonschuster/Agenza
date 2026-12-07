using Admin.SharedKernel.AspNetCore;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System.Text.Json.Nodes;

namespace Admin.SharedKernel.Tests;

[ApiController]
[Route("shelf")]
public sealed class ShelfController : ControllerBase
{
    [HttpGet]
    public IActionResult List([FromQuery] OpenApiCamelCaseTests.ShelfQuery query) => Ok(query);
}

public class OpenApiCamelCaseTests
{
    public enum ShelfFilter
    {
        Active,
        Inactive,
        All,
    }

    public sealed record ShelfQuery(string? Term = null, ShelfFilter? Status = null, Guid? CategoryId = null, int? Month = null) : PagedQuery;

    private static async Task<JsonNode> PublishedDocument()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Logging.ClearProviders();
        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddControllers().AddApplicationPart(typeof(ShelfController).Assembly).AddWireFormat();
        builder.Services.AddOpenApi(options => options.MapValueObjects().UseCamelCaseQueryParameters());

        await using var app = builder.Build();
        app.MapOpenApi();
        app.MapControllers();
        await app.StartAsync();

        var address = app.Services.GetRequiredService<Microsoft.AspNetCore.Hosting.Server.IServer>()
            .Features.Get<Microsoft.AspNetCore.Hosting.Server.Features.IServerAddressesFeature>()!.Addresses.First();
        using var client = new HttpClient { BaseAddress = new Uri(address) };
        var json = await client.GetStringAsync("/openapi/v1.json");
        await app.StopAsync();

        return JsonNode.Parse(json)!;
    }

    [Fact]
    public async Task EveryQueryParameter_IsPublishedInCamelCase()
    {
        var document = await PublishedDocument();

        var names = document["paths"]!["/shelf"]!["get"]!["parameters"]!.AsArray()
            .Select(parameter => parameter!["name"]!.GetValue<string>())
            .ToList();

        names.Should().BeEquivalentTo("term", "status", "categoryId", "month", "page", "pageSize");
    }

    [Theory]
    [InlineData("status")]
    [InlineData("categoryId")]
    [InlineData("month")]
    public async Task ANullableValueTypeQueryParameter_IsPublishedAsNullable(string name)
    {
        var document = await PublishedDocument();

        var parameter = QueryParameter(document, name);

        parameter["schema"]!.ToJsonString().Should().Contain("\"null\"");
    }

    [Theory]
    [InlineData("page")]
    [InlineData("pageSize")]
    public async Task ANonNullableQueryParameter_IsNotPublishedAsNullable(string name)
    {
        var document = await PublishedDocument();

        var parameter = QueryParameter(document, name);

        parameter["schema"]!.ToJsonString().Should().NotContain("\"null\"");
    }

    private static JsonNode QueryParameter(JsonNode document, string name) =>
        document["paths"]!["/shelf"]!["get"]!["parameters"]!.AsArray()
            .Single(parameter => parameter!["name"]!.GetValue<string>() == name)!;

    [Fact]
    public async Task AQueryEnum_IsPublishedWithCamelCaseNames()
    {
        var document = await PublishedDocument();

        var status = document["paths"]!["/shelf"]!["get"]!["parameters"]!.AsArray()
            .Single(parameter => parameter!["name"]!.GetValue<string>() == "status")!;

        status["schema"]!.ToJsonString().Should().Contain("\"active\"").And.Contain("\"inactive\"").And.Contain("\"all\"")
            .And.NotContain("\"Active\"");
    }
}
