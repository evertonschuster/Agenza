using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261129160337_AddServiceClinicFieldsAndTagIds : Migration
{
    // The scaffold paired the old duration columns with the wrong new ones and dropped ServiceTags without copying it,
    // so both were rewritten by hand: the old minimum, default and maximum keep their values under the Duration_* names,
    // and the ServiceTags rows of each service become its TagIds before the table goes away.
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<Guid[]>(
            name: "TagIds",
            schema: "services",
            table: "Services",
            type: "uuid[]",
            nullable: false,
            defaultValue: new Guid[0]);

        migrationBuilder.Sql(
            """
            UPDATE services."Services" AS service
            SET "TagIds" = tags."TagIds"
            FROM (
                SELECT "TenantId", "ServiceId", array_agg("TagsId") AS "TagIds"
                FROM services."ServiceTags"
                GROUP BY "TenantId", "ServiceId"
            ) AS tags
            WHERE tags."TenantId" = service."TenantId" AND tags."ServiceId" = service."Id";
            """);

        migrationBuilder.DropTable(
            name: "ServiceTags",
            schema: "services");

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

        migrationBuilder.RenameColumn(
            name: "MinDurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_MinMinutes");

        migrationBuilder.RenameColumn(
            name: "DurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_DefaultMinutes");

        migrationBuilder.RenameColumn(
            name: "MaxDurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_MaxMinutes");

        migrationBuilder.AddColumn<int>(
            name: "ScheduleBuffer_BeforeMinutes",
            schema: "services",
            table: "Services",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<int>(
            name: "ScheduleBuffer_AfterMinutes",
            schema: "services",
            table: "Services",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<string>(
            name: "PatientGuidance_After",
            schema: "services",
            table: "Services",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PatientGuidance_Before",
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
            name: "CK_Services_Pricing",
            schema: "services",
            table: "Services",
            sql: "\"Pricing_Price\" BETWEEN 0 AND 99999999.99 AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND 100");

        migrationBuilder.AddCheckConstraint(
            name: "CK_Services_ReturnSuggestionDays",
            schema: "services",
            table: "Services",
            sql: "\"ReturnSuggestionDays\" IS NULL OR \"ReturnSuggestionDays\" BETWEEN 1 AND 730");

        migrationBuilder.AddCheckConstraint(
            name: "CK_Services_ScheduleBuffer",
            schema: "services",
            table: "Services",
            sql: "\"ScheduleBuffer_BeforeMinutes\" BETWEEN 0 AND 120 AND \"ScheduleBuffer_AfterMinutes\" BETWEEN 0 AND 120 AND \"Duration_MaxMinutes\" + \"ScheduleBuffer_BeforeMinutes\" + \"ScheduleBuffer_AfterMinutes\" <= 1440");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_Pricing",
            schema: "services",
            table: "Services");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_ReturnSuggestionDays",
            schema: "services",
            table: "Services");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_ScheduleBuffer",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ReturnSuggestionDays",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "PatientGuidance_Before",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "PatientGuidance_After",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ScheduleBuffer_AfterMinutes",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ScheduleBuffer_BeforeMinutes",
            schema: "services",
            table: "Services");

        migrationBuilder.RenameColumn(
            name: "Duration_MaxMinutes",
            schema: "services",
            table: "Services",
            newName: "MaxDurationMinutes");

        migrationBuilder.RenameColumn(
            name: "Duration_DefaultMinutes",
            schema: "services",
            table: "Services",
            newName: "DurationMinutes");

        migrationBuilder.RenameColumn(
            name: "Duration_MinMinutes",
            schema: "services",
            table: "Services",
            newName: "MinDurationMinutes");

        migrationBuilder.RenameColumn(
            name: "Pricing_MaxDiscountPercentage",
            schema: "services",
            table: "Services",
            newName: "MaxDiscountPercentage");

        migrationBuilder.RenameColumn(
            name: "Pricing_Price",
            schema: "services",
            table: "Services",
            newName: "Price");

        migrationBuilder.CreateTable(
            name: "ServiceTags",
            schema: "services",
            columns: table => new
            {
                TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                ServiceId = table.Column<Guid>(type: "uuid", nullable: false),
                TagsId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ServiceTags", x => new { x.TenantId, x.ServiceId, x.TagsId });
                table.ForeignKey(
                    name: "FK_ServiceTags_Services_TenantId_ServiceId",
                    columns: x => new { x.TenantId, x.ServiceId },
                    principalSchema: "services",
                    principalTable: "Services",
                    principalColumns: new[] { "TenantId", "Id" },
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ServiceTags_Tags_TenantId_TagsId",
                    columns: x => new { x.TenantId, x.TagsId },
                    principalSchema: "services",
                    principalTable: "Tags",
                    principalColumns: new[] { "TenantId", "Id" },
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ServiceTags_TenantId_TagsId",
            schema: "services",
            table: "ServiceTags",
            columns: new[] { "TenantId", "TagsId" });

        migrationBuilder.Sql(
            """
            INSERT INTO services."ServiceTags" ("TenantId", "ServiceId", "TagsId")
            SELECT service."TenantId", service."Id", tag."Id"
            FROM services."Services" AS service
            CROSS JOIN LATERAL unnest(service."TagIds") AS linked("TagId")
            JOIN services."Tags" AS tag ON tag."TenantId" = service."TenantId" AND tag."Id" = linked."TagId";
            """);

        migrationBuilder.DropColumn(
            name: "TagIds",
            schema: "services",
            table: "Services");
    }
}
