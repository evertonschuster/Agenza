using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261205120915_AddClientPhoneAndBirthdayFilters : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "BirthdayMonth",
            schema: "services",
            table: "Clients",
            type: "integer",
            nullable: true,
            computedColumnSql: "EXTRACT(MONTH FROM \"BirthDate\")::integer",
            stored: true);

        migrationBuilder.AddColumn<string>(
            name: "PhoneNormalized",
            schema: "services",
            table: "Clients",
            type: "text",
            nullable: true,
            computedColumnSql: "regexp_replace(\"Phone\", '[^0-9]', '', 'g')",
            stored: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "BirthdayMonth",
            schema: "services",
            table: "Clients");

        migrationBuilder.DropColumn(
            name: "PhoneNormalized",
            schema: "services",
            table: "Clients");
    }
}
