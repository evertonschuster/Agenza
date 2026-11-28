using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261128231707_AddServicePricing : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.RenameColumn(
            name: "Price",
            schema: "services",
            table: "Services",
            newName: "Pricing_Price");

        migrationBuilder.RenameColumn(
            name: "MaxDiscountPercentage",
            schema: "services",
            table: "Services",
            newName: "Pricing_MaxDiscountPercentage");

        migrationBuilder.AddCheckConstraint(
            name: "CK_Services_Pricing",
            schema: "services",
            table: "Services",
            sql: "\"Pricing_Price\" BETWEEN 0 AND 99999999.99 AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND 100");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_Pricing",
            schema: "services",
            table: "Services");

        migrationBuilder.RenameColumn(
            name: "Pricing_Price",
            schema: "services",
            table: "Services",
            newName: "Price");

        migrationBuilder.RenameColumn(
            name: "Pricing_MaxDiscountPercentage",
            schema: "services",
            table: "Services",
            newName: "MaxDiscountPercentage");
    }
}
