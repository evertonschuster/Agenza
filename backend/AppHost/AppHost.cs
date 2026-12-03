using Admin.Logging;

var builder = DistributedApplication.CreateBuilder(args);

builder.Services.AddReadableLogging(builder.Configuration, builder.Environment);

var developmentPassword = builder.AddParameter(
    "development-password",
    "postgres",
    secret: true);

var postgres = builder.AddPostgres("postgres", password: developmentPassword)
    .WithHostPort(5432)
    .WithEnvironment("POSTGRES_DB", "appdb")
    .WithEnvironment("APP_DB_PASSWORD", developmentPassword)
    .WithInitFiles("../../infra/postgres/init")
    .WithDataVolume(builder.Configuration["Postgres:DataVolume"] ?? "agenza-postgres-data");
var appdb = postgres.AddDatabase("appdb", "appdb");

var postgresEndpoint = postgres.GetEndpoint("tcp");
var identityDatabase = builder.AddConnectionString(
    "identity-database",
    ReferenceExpression.Create(
        $"Host={postgresEndpoint.Property(EndpointProperty.Host)};" +
        $"Port={postgresEndpoint.Property(EndpointProperty.Port)};" +
        $"Database=appdb;Username=identity_app;Password={developmentPassword}"));
var servicesDatabase = builder.AddConnectionString(
    "services-database",
    ReferenceExpression.Create(
        $"Host={postgresEndpoint.Property(EndpointProperty.Host)};" +
        $"Port={postgresEndpoint.Property(EndpointProperty.Port)};" +
        $"Database=appdb;Username=services_app;Password={developmentPassword}"));

var identityMigrator = builder.AddDotnetProject(
        "identity-migrator",
        "../services/identity-service/IdentityService.Api/IdentityService.Api.csproj",
        options =>
        {
            options.ExcludeLaunchProfile = true;
            options.ExcludeKestrelEndpoints = true;
        })
    .WithArgs("--migrate")
    .WithEnvironment("ASPNETCORE_ENVIRONMENT", "Development")
    .WithReference(identityDatabase, connectionName: "Default")
    .WithEnvironment("IdentityClients__TenantProvisioning__Secret", developmentPassword)
    .WaitFor(appdb);

var identityService = builder.AddDotnetProject(
        "identity-service",
        "../services/identity-service/IdentityService.Api/IdentityService.Api.csproj",
        options => options.LaunchProfileName = "https")
    .WithHttpEndpoint(port: 5081, name: "http")
    .WithHttpsEndpoint(port: 7081, name: "https")
    .WithReference(identityDatabase, connectionName: "Default")
    .WithEnvironment("IdentityClients__TenantProvisioning__Secret", developmentPassword)
    .WaitForCompletion(identityMigrator);

var servicesMigrator = builder.AddDotnetProject(
        "services-migrator",
        "../services/services-service/ServicesService.Api/ServicesService.Api.csproj",
        options =>
        {
            options.ExcludeLaunchProfile = true;
            options.ExcludeKestrelEndpoints = true;
        })
    .WithArgs("--migrate")
    .WithEnvironment("ASPNETCORE_ENVIRONMENT", "Development")
    .WithReference(servicesDatabase, connectionName: "Default")
    .WithReference(identityService)
    .WaitFor(appdb);

var servicesService = builder.AddDotnetProject(
        "services-service",
        "../services/services-service/ServicesService.Api/ServicesService.Api.csproj",
        options => options.LaunchProfileName = "http")
    .WithHttpEndpoint(port: 5080, name: "http")
    .WithReference(servicesDatabase, connectionName: "Default")
    .WithReference(identityService)
    .WaitFor(identityService)
    .WaitForCompletion(servicesMigrator);

builder.AddDotnetProject(
        "services-mcp",
        "../services/services-service/ServicesService.Mcp/ServicesService.Mcp.csproj",
        options => options.LaunchProfileName = "https")
    .WithHttpsEndpoint(port: 7091, name: "https")
    .WithReference(servicesDatabase, connectionName: "Default")
    .WithReference(identityService)
    .WaitFor(identityService)
    // The services migrator owns the schema this host reads.
    .WaitForCompletion(servicesMigrator)
    .WithHttpHealthCheck("/health", endpointName: "https");

builder.AddViteApp("admin-frontend", "../../apps/admin-frontend")
    .WithHttpEndpoint(port: 5173)
    .WithReference(servicesService)
    .WithReference(identityService)
    .WithEnvironment("VITE_API_BASE_URL", servicesService.GetEndpoint("http"))
    .WithEnvironment("VITE_OIDC_AUTHORITY", identityService.GetEndpoint("https"))
    .WithEnvironment("VITE_OIDC_CLIENT_ID", "admin-panel")
    .WithEnvironment("VITE_OIDC_REDIRECT_URI", "http://localhost:5173/callback")
    .WithEnvironment("VITE_OIDC_POST_LOGOUT_REDIRECT_URI", "http://localhost:5173/login")
    .WithEnvironment("VITE_OIDC_SCOPE", "openid profile tenant_id services-api offline_access")
    .WaitFor(servicesService);

await builder.Build().RunAsync();
