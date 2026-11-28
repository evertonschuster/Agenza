using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261128200505_AddServicePatientInstructionsAndReturn : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "PatientInstructions",
            schema: "services",
            table: "Services",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "ReturnSuggestionDays",
            schema: "services",
            table: "Services",
            type: "integer",
            nullable: true);

        migrationBuilder.AddCheckConstraint(
            name: "CK_Services_ReturnSuggestionDays",
            schema: "services",
            table: "Services",
            sql: "\"ReturnSuggestionDays\" IS NULL OR \"ReturnSuggestionDays\" BETWEEN 1 AND 730");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_ReturnSuggestionDays",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "PatientInstructions",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ReturnSuggestionDays",
            schema: "services",
            table: "Services");
    }
}
