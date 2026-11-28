using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddServiceStatusAndModality : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Modality_AttendsInPerson",
                schema: "services",
                table: "Services",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Modality_AttendsOnline",
                schema: "services",
                table: "Services",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                schema: "services",
                table: "Services",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "Active");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Services_Modality",
                schema: "services",
                table: "Services",
                sql: "\"Modality_AttendsInPerson\" OR \"Modality_AttendsOnline\"");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Services_Status",
                schema: "services",
                table: "Services",
                sql: "\"Status\" IN ('Active', 'Inactive')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Services_Modality",
                schema: "services",
                table: "Services");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Services_Status",
                schema: "services",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "Modality_AttendsInPerson",
                schema: "services",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "Modality_AttendsOnline",
                schema: "services",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "Status",
                schema: "services",
                table: "Services");
        }
    }
}
