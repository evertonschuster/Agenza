namespace ServicesService.Tests;

internal static class ServiceTestExtensions
{
    public static Service WithCategory(this Service service, Category? category)
    {
        typeof(Service).GetProperty(nameof(Service.Category))!.SetValue(service, category);

        return service;
    }
}
