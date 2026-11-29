using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261129011524_ReplacePatientInstructionsWithGuidance : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.RenameColumn(
            name: "PatientInstructions",
            schema: "services",
            table: "Services",
            newName: "PatientGuidance_Before");

        migrationBuilder.AddColumn<string>(
            name: "PatientGuidance_After",
            schema: "services",
            table: "Services",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "PatientGuidance_After",
            schema: "services",
            table: "Services");

        migrationBuilder.RenameColumn(
            name: "PatientGuidance_Before",
            schema: "services",
            table: "Services",
            newName: "PatientInstructions");
    }
}
